import { beforeEach, describe, expect, it, vi } from "vitest";
import "../src/index.js";
import { AdaptivePlayerEngine } from "../src/player/adaptive-player-engine.js";
import type {
  VodHlsTransportLike,
  VodHlsTransportStartContext,
} from "../src/player/transports/vod-hls-transport.js";
import type { PlayerDataSource } from "../src/player/types.js";
import type {
  BirdseyeStatusResponse,
  FrigateConfigResponse,
  FrigateEvent,
  FrigateReview,
  FrigateStats,
  HomeAssistant,
} from "../src/types.js";
import { FsBirdseyeView } from "../src/components/fs-birdseye-view.js";
import { FsCameraTile } from "../src/components/fs-camera-tile.js";
import { FrigateStationPanel } from "../src/components/fs-monitor-panel.js";
import { FsTimelineBar } from "../src/components/fs-timeline-bar.js";

const NOW_SEC = Math.floor(Date.now() / 1000);

function createMockDataSource(): PlayerDataSource {
  return {
    getStreamUrls: vi.fn(async (stream: string, camera?: string) => ({
      stream,
      webrtc_http_url: `/api/frigate_station/webrtc/${stream}`,
      webrtc_ws_url: `/api/frigate_station/webrtc/${stream}/ws?uid=u1&exp=9999999999&sig=ok`,
      mse_ws_url: `/api/frigate_station/mse/${stream}/ws?uid=u1&exp=9999999999&sig=ok`,
      snapshot_url: `/api/frigate_station/media/snapshot/${camera ?? stream}/latest.jpg?uid=u1&exp=9999999999&sig=ok`,
      expires_at: 9999999999,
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
      master_url: `/api/frigate_station/vod/${camera}/${start}/${end}/master.m3u8?uid=u1&exp=9999999999&sig=ok`,
      index_url: `/api/frigate_station/vod/${camera}/${start}/${end}/index-v1-a1.m3u8?uid=u1&exp=9999999999&sig=ok`,
    })),
  };
}

class MockVodTransport implements VodHlsTransportLike {
  ctx: VodHlsTransportStartContext | null = null;
  startCalls = 0;
  seekCalls: number[] = [];
  pausedCalls: boolean[] = [];
  rateCalls: number[] = [];
  syncCalls: Array<{ master: number; rate: number }> = [];
  stopped = false;
  private window = { start: 0, end: 0 };

  async startVod(ctx: VodHlsTransportStartContext): Promise<void> {
    this.stopped = false;
    this.startCalls += 1;
    this.ctx = ctx;
    this.window = {
      start: Math.max(1, Math.floor(ctx.timestamp - 600)),
      end: Math.floor(ctx.timestamp + 1200),
    };
    await ctx.dataSource.getVodUrl(
      ctx.cameraName,
      this.window.start,
      this.window.end,
    );
    ctx.callbacks.onLoading(this.window);
    ctx.callbacks.onReady({
      window: this.window,
      tokenExpiresAtMs: 9_999_999_999_000,
      paused: ctx.paused,
      playbackRate: ctx.playbackRate,
    });
    ctx.callbacks.onTimeUpdate(ctx.timestamp);
  }

  async seekTo(timestampSec: number): Promise<void> {
    this.seekCalls.push(timestampSec);
    if (!this.ctx) return;
    const inside =
      timestampSec >= this.window.start + 15 &&
      timestampSec <= this.window.end - 15;
    if (!inside) {
      this.window = {
        start: Math.max(1, Math.floor(timestampSec - 600)),
        end: Math.floor(timestampSec + 1200),
      };
      await this.ctx.dataSource.getVodUrl(
        this.ctx.cameraName,
        this.window.start,
        this.window.end,
      );
    }
    this.ctx.callbacks.onTimeUpdate(timestampSec);
  }

  setPaused(paused: boolean): void {
    this.pausedCalls.push(paused);
  }

  setPlaybackRate(rate: 0.5 | 1 | 2 | 4): void {
    this.rateCalls.push(rate);
  }

  setMuted(): void {}

  syncClock(masterTimestamp: number, baseRate: 0.5 | 1 | 2 | 4): void {
    this.syncCalls.push({ master: masterTimestamp, rate: baseRate });
  }

  getCurrentUnixTimestamp(): number | null {
    return this.ctx?.timestamp ?? null;
  }

  getWindow() {
    return this.window;
  }

  stop(): void {
    this.stopped = true;
  }
}

async function flushUpdates(el: { updateComplete: Promise<boolean> }): Promise<void> {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
}

const MULTI_CAM_CONFIG: FrigateConfigResponse = {
  version: "0.18.2",
  operation_mode: "ui_bridge",
  labels: ["person", "car"],
  zones: ["strasse", "einfahrt"],
  go2rtc_streams: ["cam_front", "cam_carport"],
  birdseye: {
    enabled: true,
    mode: "objects",
    restream: false,
    width: 1280,
    height: 720,
  },
  cameras: [
    {
      name: "cam_front",
      enabled: true,
      detect_enabled: true,
      record_enabled: true,
      snapshots_enabled: true,
      audio_enabled: true,
      zones: ["strasse", "einfahrt"],
      objects_track: ["person", "car"],
      ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
      camera_fps: 24,
      detection_fps: 5,
      snapshot_url: "/api/frigate_station/media/snapshot/cam_front/latest.jpg?sig=ok",
    },
    {
      name: "cam_carport",
      enabled: true,
      detect_enabled: true,
      record_enabled: true,
      snapshots_enabled: true,
      audio_enabled: false,
      zones: ["einfahrt"],
      objects_track: ["person", "car"],
      ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
      camera_fps: 20,
      detection_fps: 5,
      snapshot_url: "/api/frigate_station/media/snapshot/cam_carport/latest.jpg?sig=ok",
    },
  ],
};

const MULTI_CAM_EVENTS: FrigateEvent[] = [
  {
    id: "ev-1",
    camera: "cam_front",
    label: "person",
    sub_label: "Alice",
    score: 0.92,
    top_score: 0.95,
    start_time: NOW_SEC - 10,
    end_time: NOW_SEC,
    has_clip: true,
    has_snapshot: true,
    retain_indefinitely: false,
    zones: ["einfahrt"],
    description: "Person erkannt",
  },
];

const MULTI_CAM_STATS: FrigateStats = {
  service_uptime: 1000,
  version: "0.18.2",
  detectors: {},
  storage: {},
  cameras: {},
};

const MULTI_CAM_REVIEWS: FrigateReview[] = [];

describe("VOD-HLS Engine, Multi-Camera Scrubbing & Birdseye Layout", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("supports VOD fast-path in-window seek, window-miss reload, gap handling, and exitVodToLive", async () => {
    const dataSource = createMockDataSource();
    const mockVod = new MockVodTransport();
    const timeUpdates: number[] = [];

    const engine = new AdaptivePlayerEngine({
      dataSource,
      vodTransportFactory: () => mockVod,
      onVodTimeUpdate: (ts) => timeUpdates.push(ts),
    });

    engine.start({
      cameraName: "cam_front",
      enabled: true,
      cameraFps: 24,
      recordEnabled: true,
      go2rtcStreams: ["cam_front"],
    });

    const target = NOW_SEC - 900;
    engine.startVod({
      cameraName: "cam_front",
      timestamp: target,
      paused: false,
      playbackRate: 1,
      hasRecording: true,
      recordEnabled: true,
    });
    await flushUpdates({ updateComplete: Promise.resolve(true) });

    expect(engine.getState().phase).toBe("playback_vod");
    expect(engine.getState().vodStatus).toBe("playing");
    expect(dataSource.getVodUrl).toHaveBeenCalledTimes(1);
    expect(timeUpdates).toContain(target);

    // Fast-path seek inside loaded [target-600, target+1200] makes 0 extra getVodUrl calls
    engine.seekVod(target + 120, true, true);
    await flushUpdates({ updateComplete: Promise.resolve(true) });
    expect(dataSource.getVodUrl).toHaveBeenCalledTimes(1);
    expect(mockVod.seekCalls).toContain(target + 120);

    // Window-miss seek triggers new getVodUrl
    engine.seekVod(target - 2000, true, true);
    await flushUpdates({ updateComplete: Promise.resolve(true) });
    expect(dataSource.getVodUrl).toHaveBeenCalledTimes(2);

    // Gap handling avoids getVodUrl completely
    engine.seekVod(target - 2500, false, true);
    expect(engine.getState().vodStatus).toBe("gap");
    expect(dataSource.getVodUrl).toHaveBeenCalledTimes(2);

    // Exit back to Live
    engine.exitVodToLive();
    expect(mockVod.stopped).toBe(true);
    expect(engine.getState().phase).not.toBe("playback_vod");
    engine.dispose();
  });

  it("synchronizes cam_front and cam_carport on timeline scrub and resets both on Zur Live", async () => {
    const birdseyeStatus: BirdseyeStatusResponse = {
      birdseye: { enabled: true, mode: "objects", restream: false, width: 1280, height: 720 },
      stream_available: false,
      webrtc_ws_url: null,
      mse_ws_url: null,
      webrtc_http_url: null,
      restream_hint: "Enable birdseye.restream in Frigate config for live WebRTC/MSE streaming",
    };

    const callWS = vi.fn(async (msg: Record<string, unknown>) => {
      switch (msg.type) {
        case "frigate_station/config/get":
          return MULTI_CAM_CONFIG;
        case "frigate_station/events/list":
          return { events: MULTI_CAM_EVENTS };
        case "frigate_station/reviews/list":
          return { reviews: MULTI_CAM_REVIEWS };
        case "frigate_station/system/stats":
          return MULTI_CAM_STATS;
        case "frigate_station/recordings/segments":
          return {
            camera: msg.camera,
            segments: [
              {
                id: `seg-${String(msg.camera)}`,
                start_time: NOW_SEC - 3600,
                end_time: NOW_SEC,
                duration: 3600,
                motion: 12,
                objects: 2,
                events: 1,
              },
            ],
          };
        case "frigate_station/vod/url":
          return {
            camera: String(msg.camera),
            start: Number(msg.start),
            end: Number(msg.end),
            master_url: `/api/frigate_station/vod/${String(msg.camera)}/${String(msg.start)}/${String(msg.end)}/master.m3u8?uid=u1&exp=9999999999&sig=ok`,
            index_url: `/api/frigate_station/vod/${String(msg.camera)}/${String(msg.start)}/${String(msg.end)}/index-v1-a1.m3u8?uid=u1&exp=9999999999&sig=ok`,
          };
        case "frigate_station/birdseye":
          return birdseyeStatus;
        default:
          return { ok: true };
      }
    });

    const hass: HomeAssistant = {
      user: { id: "u1", name: "Alice", is_admin: true },
      callWS: callWS as HomeAssistant["callWS"],
    };

    const panel = document.createElement("frigate-station-panel") as FrigateStationPanel;
    panel.hass = hass;
    document.body.appendChild(panel);
    await flushUpdates(panel);

    // Parallel segment calls were executed for both cameras
    const segCalls = callWS.mock.calls.filter(
      ([arg]) => arg.type === "frigate_station/recordings/segments",
    );
    expect(segCalls.map(([arg]) => arg.camera)).toEqual(
      expect.arrayContaining(["cam_front", "cam_carport"]),
    );

    const timeline = panel.shadowRoot?.querySelector("fs-timeline-bar") as FsTimelineBar;
    expect(timeline).not.toBeNull();
    expect(timeline.cameras).toEqual(["cam_front", "cam_carport"]);

    // Scrub backward 600s via fs-seek
    const seekTarget = NOW_SEC - 600;
    timeline.dispatchEvent(
      new CustomEvent("fs-seek", {
        detail: { timestamp: seekTarget, immediate: true },
        bubbles: true,
        composed: true,
      }),
    );
    await flushUpdates(panel);

    const tiles = Array.from(
      panel.shadowRoot?.querySelectorAll("fs-camera-tile") ?? [],
    ) as FsCameraTile[];
    expect(tiles).toHaveLength(2);
    expect(tiles[0].playbackMode).toBe("vod");
    expect(tiles[1].playbackMode).toBe("vod");
    expect(tiles[0].vodTimestamp).toBe(seekTarget);
    expect(tiles[1].vodTimestamp).toBe(seekTarget);
    expect(tiles[0].shadowRoot?.querySelector("video.live-video")).not.toBeNull();
    expect(tiles[1].shadowRoot?.querySelector("video.live-video")).not.toBeNull();

    // Return to Live via timeline control
    timeline.dispatchEvent(
      new CustomEvent("fs-return-live", { bubbles: true, composed: true }),
    );
    await flushUpdates(panel);

    expect(tiles[0].playbackMode).toBe("live");
    expect(tiles[1].playbackMode).toBe("live");

    // Switch to Birdseye layout -> pauses to VOD on timeline seek -> restores on Zur Live
    const birdseyeBtn = Array.from(
      panel.shadowRoot?.querySelectorAll("button") ?? [],
    ).find((b) => b.textContent?.trim() === "Birdseye");
    expect(birdseyeBtn).toBeDefined();
    birdseyeBtn?.click();
    await flushUpdates(panel);

    const birdseyeView = panel.shadowRoot?.querySelector(
      "fs-birdseye-view",
    ) as FsBirdseyeView | null;
    expect(birdseyeView).not.toBeNull();
    expect(birdseyeView?.shadowRoot?.textContent).toContain("BIRDSEYE");
    expect(birdseyeView?.shadowRoot?.textContent).toContain(
      "Enable birdseye.restream in Frigate config",
    );

    // Seeking while in Birdseye enters coupled VOD grid with status pill
    timeline.dispatchEvent(
      new CustomEvent("fs-seek", {
        detail: { timestamp: NOW_SEC - 300, immediate: true },
        bubbles: true,
        composed: true,
      }),
    );
    await flushUpdates(panel);
    expect(panel.shadowRoot?.textContent).toContain(
      "VOD-Wiedergabe (Birdseye pausiert)",
    );

    // Zur Live restores <fs-birdseye-view>
    timeline.dispatchEvent(
      new CustomEvent("fs-return-live", { bubbles: true, composed: true }),
    );
    await flushUpdates(panel);
    expect(panel.shadowRoot?.querySelector("fs-birdseye-view")).not.toBeNull();
  });

  it("renders Birdseye native restream when stream_available=true and enforces admin RBAC on controls", async () => {
    const view = document.createElement("fs-birdseye-view") as FsBirdseyeView;
    view.cameras = MULTI_CAM_CONFIG.cameras;
    view.events = MULTI_CAM_EVENTS;
    view.isAdmin = false;
    view.birdseyeStatus = {
      birdseye: { enabled: true, mode: "objects", restream: true, width: 1280, height: 720 },
      stream_available: true,
      webrtc_ws_url: "/api/frigate_station/webrtc/birdseye/ws?uid=u1&exp=9999999999&sig=ok",
      mse_ws_url: "/api/frigate_station/mse/birdseye/ws?uid=u1&exp=9999999999&sig=ok",
      webrtc_http_url: "/api/frigate_station/webrtc/birdseye?uid=u1&exp=9999999999&sig=ok",
      restream_hint: null,
    };
    view.hass = {
      user: { id: "u2", name: "Guest", is_admin: false },
      callWS: vi.fn(async () => ({})) as HomeAssistant["callWS"],
    };
    document.body.appendChild(view);
    await flushUpdates(view);

    expect(view.shadowRoot?.querySelector("video.live-video")).not.toBeNull();

    const modeHandler = vi.fn();
    view.addEventListener("fs-birdseye-mode", modeHandler);
    const motionBtn = Array.from(
      view.shadowRoot?.querySelectorAll("button") ?? [],
    ).find((b) => b.textContent?.trim() === "Motion");
    expect(motionBtn?.getAttribute("aria-disabled")).toBe("true");
    motionBtn?.click();
    expect(modeHandler).not.toHaveBeenCalled();

    view.isAdmin = true;
    await flushUpdates(view);
    motionBtn?.click();
    expect(modeHandler).toHaveBeenCalledTimes(1);
    expect(modeHandler.mock.calls[0][0].detail).toEqual({ mode: "motion" });
  });
});
