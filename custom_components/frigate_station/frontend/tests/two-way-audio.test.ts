import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/index.js";
import type { FsCameraTile } from "../src/components/fs-camera-tile.js";
import { TwoWayAudioSession } from "../src/player/two-way-audio.js";
import type { CameraMetadata, HomeAssistant } from "../src/types.js";

const SAMPLE_CAMERA: CameraMetadata = {
  name: "cam_front",
  enabled: true,
  detect_enabled: true,
  record_enabled: true,
  snapshots_enabled: true,
  audio_enabled: true,
  zones: ["strasse"],
  objects_track: ["person"],
  ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
  camera_fps: 24,
  detection_fps: 5,
  snapshot_url: "/api/frigate_station/media/snapshot/cam_front/latest.jpg?uid=u1&exp=9999999999&sig=ok",
};

function createFakeStream() {
  const stop = vi.fn();
  const track = {
    kind: "audio",
    stop,
  } as unknown as MediaStreamTrack;
  const stream = {
    getAudioTracks: () => [track],
    getTracks: () => [track],
  } as unknown as MediaStream;
  return { stream, track, stop };
}

async function flush(el: { updateComplete: Promise<boolean> }): Promise<void> {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
}

describe("TwoWayAudioSession & <fs-camera-tile> 2-way audio", () => {
  const originalMediaDevices = navigator.mediaDevices;
  const originalSecureContext = Object.getOwnPropertyDescriptor(
    window,
    "isSecureContext",
  );

  beforeEach(() => {
    document.body.innerHTML = "";
    Object.defineProperty(window, "isSecureContext", {
      value: true,
      configurable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: originalMediaDevices,
      configurable: true,
    });
    if (originalSecureContext) {
      Object.defineProperty(window, "isSecureContext", originalSecureContext);
    }
    vi.restoreAllMocks();
  });

  it("enforces privacy guard (never calls getUserMedia proactively) and rejects unsupported/insecure contexts", async () => {
    const getUserMedia = vi.fn();
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia },
      configurable: true,
    });

    const session = new TwoWayAudioSession({
      supported: false,
      transportKind: "webrtc",
    });
    expect(session.canTransmit()).toBe(false);
    expect(session.getDisabledReason()).toBe("Sprechfunk nicht unterstützt");
    expect(getUserMedia).not.toHaveBeenCalled();

    const okUnsupported = await session.start();
    expect(okUnsupported).toBe(false);
    expect(session.getState().pttState).toBe("error");
    expect(getUserMedia).not.toHaveBeenCalled();

    session.setSupported(true);
    Object.defineProperty(window, "isSecureContext", {
      value: false,
      configurable: true,
    });
    expect(session.canTransmit()).toBe(false);
    expect(session.getDisabledReason()).toBe("HTTPS erforderlich für 2-Wege-Audio");
    const okInsecure = await session.start();
    expect(okInsecure).toBe(false);
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("acquires microphone on demand, binds track, and stops tracks deterministically on stop/transport switch/dispose", async () => {
    const { stream, track, stop } = createFakeStream();
    const getUserMedia = vi.fn(async () => stream);
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia },
      configurable: true,
    });

    const binder = vi.fn(async () => undefined);
    const states: string[] = [];
    const session = new TwoWayAudioSession({
      supported: true,
      transportKind: "webrtc",
      binder,
      onStateChange: (s) => states.push(s.pttState),
    });

    const started = await session.start();
    expect(started).toBe(true);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(binder).toHaveBeenCalledWith(track);
    expect(session.getState().active).toBe(true);

    // Switching away from WebRTC stops active mic capture immediately
    session.setTransportKind("mse");
    await new Promise((r) => setTimeout(r, 0));
    expect(stop).toHaveBeenCalledTimes(1);
    expect(binder).toHaveBeenLastCalledWith(null);
    expect(session.getState().pttState).toBe("idle");

    // Toggle starts again and stops on second toggle
    session.setTransportKind("webrtc");
    await session.toggle();
    expect(session.getState().active).toBe(true);
    await session.toggle();
    expect(session.getState().pttState).toBe("idle");
    expect(stop).toHaveBeenCalledTimes(2);
    expect(states).toContain("transmitting");
  });

  it("prevents race condition when stop() is called while getUserMedia is pending", async () => {
    const { stream, stop } = createFakeStream();
    let resolveMedia!: (s: MediaStream) => void;
    const getUserMedia = vi.fn(
      () =>
        new Promise<MediaStream>((resolve) => {
          resolveMedia = resolve;
        }),
    );
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia },
      configurable: true,
    });

    const binder = vi.fn(async () => undefined);
    const session = new TwoWayAudioSession({
      supported: true,
      transportKind: "webrtc",
      binder,
    });

    const startPromise = session.start();
    expect(session.getState().pttState).toBe("acquiring");
    await session.stop();

    resolveMedia(stream);
    const started = await startPromise;
    expect(started).toBe(false);
    expect(stop).toHaveBeenCalledTimes(1);
    expect(binder).not.toHaveBeenCalledWith(expect.objectContaining({ kind: "audio" }));
    expect(session.getState().pttState).toBe("idle");
  });

  it("integrates PTT keyboard toggle, Escape stop, and audio-track-aware mute inside <fs-camera-tile>", async () => {
    const { stream, stop } = createFakeStream();
    const getUserMedia = vi.fn(async () => stream);
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia },
      configurable: true,
    });

    const hass: HomeAssistant = {
      user: { id: "alice", name: "Alice", is_admin: true },
      callWS: vi.fn(async (msg: Record<string, unknown>) => {
        if (msg.type === "frigate_station/stream/urls") {
          return {
            stream: "cam_front_sub",
            webrtc_http_url: "/api/frigate_station/webrtc/cam_front_sub",
            webrtc_ws_url: "/api/frigate_station/webrtc/cam_front_sub/ws?uid=u1&exp=9999999999&sig=ok",
            mse_ws_url: "/api/frigate_station/mse/cam_front_sub/ws?uid=u1&exp=9999999999&sig=ok",
            snapshot_url: SAMPLE_CAMERA.snapshot_url,
            expires_at: 9999999999,
            capabilities: {
              video: true,
              audio: false,
              audio_codec: "PCMA/8000",
              two_way_audio: true,
              mse_audio_supported: false,
            },
          };
        }
        return {};
      }) as unknown as HomeAssistant["callWS"],
    };

    const tile = document.createElement("fs-camera-tile") as FsCameraTile;
    tile.hass = hass;
    tile.camera = SAMPLE_CAMERA;
    tile.go2rtcStreams = ["cam_front", "cam_front_sub"];
    document.body.appendChild(tile);
    await flush(tile);

    // Simulate active WebRTC transport + session ready for PTT
    const controller = (tile as unknown as {
      playerController: {
        twoWayAudio: TwoWayAudioSession;
        engine: {
          dispatch: (ev: unknown) => void;
        };
      };
    }).playerController;
    controller.twoWayAudio.setSupported(true);
    controller.twoWayAudio.setTransportKind("webrtc");
    controller.engine.dispatch({
      type: "FIRST_FRAME",
      transport: "webrtc",
      firstFrameMs: 120,
      hasAudioTrack: false,
      twoWayAudioSupported: true,
    });
    await flush(tile);

    // Mute button reflects missing audio track cleanly
    const muteBtn = tile.shadowRoot?.querySelector(
      'button[aria-label="Kein Audio im aktuellen Stream"]',
    ) as HTMLButtonElement | null;
    expect(muteBtn?.getAttribute("aria-disabled")).toBe("true");

    const pttBtn = tile.shadowRoot?.querySelector(
      'button[aria-label*="Sprechfunk (Push-to-Talk)"]',
    ) as HTMLButtonElement;
    expect(pttBtn.getAttribute("aria-disabled")).toBe("false");

    pttBtn.dispatchEvent(
      new KeyboardEvent("keydown", { key: " ", bubbles: true }),
    );
    await flush(tile);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(pttBtn.getAttribute("aria-pressed")).toBe("true");
    expect(tile.shadowRoot?.textContent).toContain("TX AKTIV");

    pttBtn.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await flush(tile);
    expect(stop).toHaveBeenCalled();
    expect(pttBtn.getAttribute("aria-pressed")).toBe("false");

    tile.remove();
  });
});
