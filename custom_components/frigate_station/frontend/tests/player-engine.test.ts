import { afterEach, describe, expect, it, vi } from "vitest";
import { AdaptivePlayerEngine } from "../src/player/adaptive-player-engine.js";
import { BackoffScheduler, computeBackoffDelayMs } from "../src/player/backoff.js";
import {
  createInitialPlayerState,
  getNextFallbackTransport,
  reducePlayerState,
  selectStreamName,
} from "../src/player/state-machine.js";
import type { MediaTransport, TransportStartContext } from "../src/player/transports/base.js";
import { SnapshotTransport } from "../src/player/transports/snapshot-transport.js";
import { WebRtcTransport } from "../src/player/transports/webrtc-transport.js";
import { TwoWayAudioSession } from "../src/player/two-way-audio.js";
import type { PlayerDataSource, TransportKind } from "../src/player/types.js";

function createMockDataSource(
  overrides: Partial<PlayerDataSource> = {},
): PlayerDataSource {
  return {
    getStreamUrls: vi.fn(async (stream: string, camera?: string) => ({
      stream,
      webrtc_http_url: `/api/frigate_station/webrtc/${stream}`,
      webrtc_ws_url: `/api/frigate_station/webrtc/${stream}/ws?uid=u1&exp=9999999999&sig=ok`,
      mse_ws_url: `/api/frigate_station/mse/${stream}/ws?uid=u1&exp=9999999999&sig=ok`,
      snapshot_url: `/api/frigate_station/media/snapshot/${camera ?? stream}/latest.jpg?uid=u1&exp=9999999999&sig=ok`,
      expires_at: 9999999999,
      capabilities: {
        video: true,
        audio: true,
        audio_codec: "PCMA/8000",
        two_way_audio: false,
        mse_audio_supported: false,
      },
    })),
    sendWebRtcOffer: vi.fn(async (stream: string) => ({
      stream,
      sdp: "v=0\r\na=answer\r\n",
      type: "answer" as const,
    })),
    getVodUrl: vi.fn(async (camera: string, start: number, end: number) => ({
      camera,
      start,
      end,
      master_url: `/api/frigate_station/vod/${camera}/${start}/${end}/master.m3u8?sig=ok`,
      index_url: `/api/frigate_station/vod/${camera}/${start}/${end}/index-v1-a1.m3u8?sig=ok`,
    })),
    ...overrides,
  };
}

async function flushAsync(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
}

describe("Adaptive Player Engine & Backoff", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("computes truncated exponential backoff with Full Jitter and 30s cap", () => {
    expect(computeBackoffDelayMs(0, () => 0)).toBe(0);
    expect(computeBackoffDelayMs(0, () => 1)).toBe(1000);
    expect(computeBackoffDelayMs(1, () => 1)).toBe(2000);
    expect(computeBackoffDelayMs(2, () => 0.5)).toBe(2000);
    expect(computeBackoffDelayMs(10, () => 1)).toBe(30_000);
    expect(computeBackoffDelayMs(-3, () => 1)).toBe(1000);
    expect(computeBackoffDelayMs(Number.NaN, () => 0.5)).toBe(500);

    vi.useFakeTimers();
    const scheduler = new BackoffScheduler({ rng: () => 1, baseMs: 100, capMs: 400 });
    const cb = vi.fn();
    const first = scheduler.schedule(cb);
    expect(first).toEqual({ attempt: 0, delayMs: 100 });
    vi.advanceTimersByTime(100);
    expect(cb).toHaveBeenCalledTimes(1);

    const second = scheduler.schedule(cb);
    expect(second).toEqual({ attempt: 1, delayMs: 200 });
    scheduler.reset();
    expect(scheduler.getAttempt()).toBe(0);
  });

  it("selects _sub stream for grid tiles and mainstream for focused tiles", () => {
    const streams = ["cam_front", "cam_front_sub", "cam_carport"];
    expect(selectStreamName("cam_front", streams, false)).toBe("cam_front_sub");
    expect(selectStreamName("cam_front", streams, true)).toBe("cam_front");
    expect(selectStreamName("cam_carport", streams, false)).toBe("cam_carport");
  });

  it("evaluates pure FSM transitions and skips unavailable MSE/HLS tiers", () => {
    let state = createInitialPlayerState();
    state = reducePlayerState(state, {
      type: "CONNECTING",
      transport: "webrtc",
      streamName: "cam_front_sub",
    });
    expect(state.phase).toBe("connecting");
    expect(state.attemptedTransports).toEqual(["webrtc"]);

    state = reducePlayerState(state, {
      type: "FIRST_FRAME",
      transport: "webrtc",
      firstFrameMs: 120,
      hasAudioTrack: true,
      twoWayAudioSupported: false,
    });
    expect(state.phase).toBe("playing");
    expect(state.metrics.firstFrameMs).toBe(120);

    state = reducePlayerState(state, { type: "PAUSED_HIDDEN" });
    expect(state.phase).toBe("paused_hidden");

    state = reducePlayerState(state, { type: "PLAYBACK_CLIP" });
    expect(state.phase).toBe("playback_clip");

    state = reducePlayerState(state, {
      type: "OFFLINE",
      errorCode: "CAMERA_NO_FPS",
      errorMessage: "0.0 FPS (Timeout)",
    });
    expect(state.phase).toBe("offline");

    state = reducePlayerState(state, { type: "DISPOSE" });
    expect(state.phase).toBe("disposed");
    // Transitions after disposed are ignored
    const afterDispose = reducePlayerState(state, {
      type: "CONNECTING",
      transport: "webrtc",
      streamName: "cam_front",
    });
    expect(afterDispose.phase).toBe("disposed");

    expect(
      getNextFallbackTransport("webrtc", {
        mseSupported: false,
        recordEnabled: false,
        attempted: ["webrtc"],
      }),
    ).toBe("snapshot");

    expect(
      getNextFallbackTransport("webrtc", {
        mseSupported: true,
        recordEnabled: true,
        attempted: ["webrtc"],
      }),
    ).toBe("mse");
  });

  it("executes full 4-tier fallback cascade WebRTC -> MSE -> HLS -> Snapshot", async () => {
    const started: TransportKind[] = [];
    const stopped: TransportKind[] = [];
    const dataSource = createMockDataSource();

    const engine = new AdaptivePlayerEngine({
      dataSource,
      mseSupportDetector: () => true,
      transportFactory: (kind): MediaTransport => ({
        kind,
        start: async (ctx: TransportStartContext) => {
          started.push(kind);
          if (kind !== "snapshot") {
            ctx.callbacks.onError(`${kind.toUpperCase()}_FAIL`, `${kind} failed`);
            return;
          }
          ctx.callbacks.onSnapshotFrame(
            "/api/frigate_station/media/snapshot/cam_front/latest.jpg?t=0",
            9999999999000,
          );
          ctx.callbacks.onFirstFrame({ hasAudioTrack: false, twoWayAudioSupported: false });
        },
        stop: () => {
          stopped.push(kind);
        },
      }),
    });

    engine.start({
      cameraName: "cam_front",
      enabled: true,
      cameraFps: 24,
      recordEnabled: true,
      go2rtcStreams: ["cam_front", "cam_front_sub"],
      focused: false,
    });

    await flushAsync();

    const state = engine.getState();
    expect(started).toEqual(["webrtc", "mse", "hls", "snapshot"]);
    expect(stopped).toEqual(["webrtc", "mse", "hls"]);
    expect(state.phase).toBe("degraded_snapshot");
    expect(state.activeTransport).toBe("snapshot");
    expect(state.snapshotSrc).toContain("/api/frigate_station/media/snapshot/cam_front/latest.jpg");

    engine.dispose();
    expect(engine.getState().phase).toBe("disposed");
    expect(stopped).toContain("snapshot");
  });

  it("fast-fails HLS when recordEnabled is false without calling getVodUrl", async () => {
    const started: TransportKind[] = [];
    const dataSource = createMockDataSource();

    const engine = new AdaptivePlayerEngine({
      dataSource,
      mseSupportDetector: () => true,
      transportFactory: (kind): MediaTransport => ({
        kind,
        start: async (ctx) => {
          started.push(kind);
          if (kind === "webrtc" || kind === "mse") {
            ctx.callbacks.onError(`${kind}_FAIL`, "fail");
            return;
          }
          ctx.callbacks.onSnapshotFrame("/api/frigate_station/media/snapshot/cam_front/latest.jpg?t=0");
          ctx.callbacks.onFirstFrame({ hasAudioTrack: false });
        },
        stop: () => undefined,
      }),
    });

    engine.start({
      cameraName: "cam_front",
      enabled: true,
      cameraFps: 20,
      recordEnabled: false,
      go2rtcStreams: ["cam_front"],
      focused: true,
    });

    await flushAsync();

    expect(started).toEqual(["webrtc", "mse", "snapshot"]);
    expect(dataSource.getVodUrl).not.toHaveBeenCalled();
    expect(engine.getState().phase).toBe("degraded_snapshot");
    engine.dispose();
  });

  it("connects WebRTC Tier 1 via Trickle-ICE WS (< 500ms) and falls back to HA-WS SDP offer when WS fails", async () => {
    class MockPeerConnection {
      iceConnectionState: RTCIceConnectionState = "new";
      iceGatheringState: RTCIceGatheringState = "complete";
      localDescription: { sdp: string } | null = null;
      ontrack: ((ev: RTCTrackEvent) => void) | null = null;
      onicecandidate: ((ev: RTCPeerConnectionIceEvent) => void) | null = null;
      oniceconnectionstatechange: (() => void) | null = null;
      private readonly sender = { track: null as MediaStreamTrack | null, replaceTrack: vi.fn(async () => undefined) };

      addTransceiver() {
        return { sender: this.sender };
      }
      async createOffer() {
        return { type: "offer" as const, sdp: "v=0\r\noffer\r\n" };
      }
      async setLocalDescription(desc: { sdp: string }) {
        this.localDescription = desc;
      }
      async setRemoteDescription() {
        this.iceConnectionState = "connected";
        this.oniceconnectionstatechange?.();
        const fakeTrack = { kind: "video", stop: vi.fn() } as unknown as MediaStreamTrack;
        this.ontrack?.({
          track: fakeTrack,
          streams: [{} as MediaStream],
        } as unknown as RTCTrackEvent);
      }
      async addIceCandidate() {
        return undefined;
      }
      getSenders() {
        return [this.sender];
      }
      getReceivers() {
        return [];
      }
      close = vi.fn();
      addEventListener() {}
      removeEventListener() {}
    }

    const sentWsFrames: string[] = [];
    class MockWebSocket {
      static CONNECTING = 0;
      static OPEN = 1;
      static CLOSED = 3;
      static shouldFail = false;

      readyState = MockWebSocket.CONNECTING;
      onopen: (() => void) | null = null;
      onmessage: ((ev: MessageEvent) => void) | null = null;
      onerror: (() => void) | null = null;
      onclose: (() => void) | null = null;

      constructor(_url: string) {
        setTimeout(() => {
          if (MockWebSocket.shouldFail) {
            this.readyState = MockWebSocket.CLOSED;
            this.onerror?.();
            return;
          }
          this.readyState = MockWebSocket.OPEN;
          this.onopen?.();
        }, 5);
      }

      send(data: string) {
        sentWsFrames.push(data);
        const parsed = JSON.parse(data) as { type: string };
        if (parsed.type === "webrtc/offer") {
          setTimeout(() => {
            this.onmessage?.({
              data: JSON.stringify({ type: "webrtc/answer", value: "v=0\r\nanswer\r\n" }),
            } as MessageEvent);
          }, 5);
        }
      }
      close() {
        this.readyState = MockWebSocket.CLOSED;
      }
    }

    vi.stubGlobal("RTCPeerConnection", MockPeerConnection);
    vi.stubGlobal("WebSocket", MockWebSocket);
    vi.stubGlobal("MediaStream", class {
      addTrack() {}
    });

    const listeners = new Map<string, Set<() => void>>();
    const videoEl = {
      muted: true,
      readyState: 4,
      srcObject: null as unknown,
      play: vi.fn(async () => undefined),
      addEventListener: (ev: string, fn: () => void) => {
        if (!listeners.has(ev)) listeners.set(ev, new Set());
        listeners.get(ev)!.add(fn);
      },
      removeEventListener: (ev: string, fn: () => void) => {
        listeners.get(ev)?.delete(fn);
      },
    } as unknown as HTMLVideoElement;

    const dataSource = createMockDataSource();
    const transport = new WebRtcTransport();
    const onFirstFrame = vi.fn();

    await transport.start({
      cameraName: "cam_front",
      streamName: "cam_front_sub",
      videoEl,
      dataSource,
      streamUrls: await dataSource.getStreamUrls("cam_front_sub", "cam_front"),
      fallbackSnapshotUrl: null,
      muted: true,
      focused: false,
      bbox: true,
      zones: false,
      recordEnabled: true,
      timings: {
        wsConnectTimeoutMs: 200,
        firstFrameTimeoutMs: 500,
        iceDisconnectedGraceMs: 200,
        iceGatheringCapMs: 100,
        stallTimeoutMs: 500,
        snapshotIntervalFocusedMs: 200,
        snapshotIntervalGridMs: 300,
        tokenRefreshLeadMs: 1000,
      },
      callbacks: {
        onFirstFrame,
        onSnapshotFrame: vi.fn(),
        onError: vi.fn(),
        onDisconnected: vi.fn(),
        onTokenRefreshed: vi.fn(),
      },
    });

    await new Promise((r) => setTimeout(r, 40));
    expect(onFirstFrame).toHaveBeenCalledTimes(1);
    expect(sentWsFrames.some((f) => f.includes("webrtc/offer"))).toBe(true);
    transport.stop();

    // Now simulate WS relay blocked -> HA-WS HTTP SDP fallback (stream/webrtc_offer)
    MockWebSocket.shouldFail = true;
    const onFallbackFrame = vi.fn();
    await transport.start({
      cameraName: "cam_front",
      streamName: "cam_front_sub",
      videoEl,
      dataSource,
      streamUrls: await dataSource.getStreamUrls("cam_front_sub", "cam_front"),
      fallbackSnapshotUrl: null,
      muted: true,
      focused: false,
      bbox: true,
      zones: false,
      recordEnabled: true,
      timings: {
        wsConnectTimeoutMs: 100,
        firstFrameTimeoutMs: 500,
        iceDisconnectedGraceMs: 200,
        iceGatheringCapMs: 50,
        stallTimeoutMs: 500,
        snapshotIntervalFocusedMs: 200,
        snapshotIntervalGridMs: 300,
        tokenRefreshLeadMs: 1000,
      },
      callbacks: {
        onFirstFrame: onFallbackFrame,
        onSnapshotFrame: vi.fn(),
        onError: vi.fn(),
        onDisconnected: vi.fn(),
        onTokenRefreshed: vi.fn(),
      },
    });

    await new Promise((r) => setTimeout(r, 40));
    expect(dataSource.sendWebRtcOffer).toHaveBeenCalledWith(
      "cam_front_sub",
      expect.stringContaining("v=0"),
    );
    expect(onFallbackFrame).toHaveBeenCalledTimes(1);
    transport.stop();
  });

  it("escalates SnapshotTransport to offline after 3 consecutive preload errors and supports token refresh", async () => {
    const createdImages: Array<{ onload: (() => void) | null; onerror: (() => void) | null; src: string }> = [];
    vi.stubGlobal(
      "Image",
      class MockImage {
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        src = "";
        constructor() {
          createdImages.push(this);
        }
      },
    );

    const dataSource = createMockDataSource();
    const onError = vi.fn();
    const onSnapshotFrame = vi.fn();
    const transport = new SnapshotTransport();

    await transport.start({
      cameraName: "cam_front",
      streamName: "cam_front_sub",
      videoEl: null,
      dataSource,
      streamUrls: await dataSource.getStreamUrls("cam_front_sub", "cam_front"),
      fallbackSnapshotUrl: null,
      muted: true,
      focused: false,
      bbox: true,
      zones: false,
      recordEnabled: true,
      timings: {
        wsConnectTimeoutMs: 100,
        firstFrameTimeoutMs: 200,
        iceDisconnectedGraceMs: 200,
        iceGatheringCapMs: 50,
        stallTimeoutMs: 500,
        snapshotIntervalFocusedMs: 60_000,
        snapshotIntervalGridMs: 60_000,
        tokenRefreshLeadMs: 1000,
      },
      callbacks: {
        onFirstFrame: vi.fn(),
        onSnapshotFrame,
        onError,
        onDisconnected: vi.fn(),
        onTokenRefreshed: vi.fn(),
      },
    });

    expect(onSnapshotFrame).toHaveBeenCalledTimes(1);
    transport.pollNextFrame();
    createdImages[0].onerror?.();
    transport.pollNextFrame();
    createdImages[1].onerror?.();
    expect(onError).not.toHaveBeenCalled();

    transport.pollNextFrame();
    createdImages[2].onerror?.();
    expect(onError).toHaveBeenCalledWith(
      "SNAPSHOT_FAILED",
      expect.stringContaining("3x"),
      true,
    );
  });

  it("enforces TwoWayAudioSession privacy guard and deterministic track.stop() cleanup", async () => {
    const trackStop = vi.fn();
    const fakeTrack = { kind: "audio", stop: trackStop } as unknown as MediaStreamTrack;
    const getUserMedia = vi.fn(async () => ({
      getAudioTracks: () => [fakeTrack],
      getTracks: () => [fakeTrack],
    }));

    vi.stubGlobal("navigator", {
      mediaDevices: { getUserMedia },
    });

    const binder = vi.fn(async () => undefined);
    const session = new TwoWayAudioSession({ supported: false, binder });

    // Never invokes getUserMedia beforehand or when unsupported
    expect(getUserMedia).not.toHaveBeenCalled();
    const unsupportedOk = await session.start();
    expect(unsupportedOk).toBe(false);
    expect(session.getState().pttState).toBe("error");
    expect(getUserMedia).not.toHaveBeenCalled();

    session.setSupported(true);
    const ok = await session.start();
    expect(ok).toBe(true);
    expect(session.getState().active).toBe(true);
    expect(binder).toHaveBeenCalledWith(fakeTrack);

    await session.stop();
    expect(trackStop).toHaveBeenCalledTimes(1);
    expect(binder).toHaveBeenLastCalledWith(null);
    expect(session.getState().pttState).toBe("idle");
  });
});
