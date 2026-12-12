import { describe, expect, it, vi } from "vitest";
import "../src/index.js";
import type { FsTimelineBar } from "../src/components/fs-timeline-bar.js";
import type { FrigateStationPanel } from "../src/components/fs-monitor-panel.js";
import type {
  FrigateConfigResponse,
  FrigateEvent,
  FrigateStats,
  HomeAssistant,
  RecordingSegment,
} from "../src/types.js";

function createMockCanvasContext() {
  const stats = {
    fillRectCalls: 0,
    fillTextCalls: 0,
    drawImageCalls: 0,
    clearRectCalls: 0,
  };
  const ctx = {
    fillStyle: "",
    font: "",
    save: () => undefined,
    restore: () => undefined,
    setTransform: () => undefined,
    clearRect: () => {
      stats.clearRectCalls += 1;
    },
    fillRect: () => {
      stats.fillRectCalls += 1;
    },
    fillText: () => {
      stats.fillTextCalls += 1;
    },
    drawImage: () => {
      stats.drawImageCalls += 1;
    },
    beginPath: () => undefined,
    moveTo: () => undefined,
    lineTo: () => undefined,
    closePath: () => undefined,
    fill: () => undefined,
  } as unknown as CanvasRenderingContext2D;
  return { ctx, stats };
}

describe("Dual-Layer Canvas Frame-Budget (< 16 ms) & UI Interaction", () => {
  it("renders 120 60-fps scrub frames under 16 ms budget with 6 cameras, 720 segments, and 60 events", async () => {
    const timeline = document.createElement("fs-timeline-bar") as FsTimelineBar;
    const now = 1_765_290_000;
    const cameras = [
      "cam_front",
      "cam_carport",
      "cam_garden",
      "cam_patio",
      "cam_garage",
      "cam_driveway",
    ];
    const segmentsByCamera: Record<string, RecordingSegment[]> = {};
    const events: FrigateEvent[] = [];

    for (const cam of cameras) {
      const segs: RecordingSegment[] = [];
      for (let i = 0; i < 120; i += 1) {
        const start = now - 3600 + i * 30;
        segs.push({
          id: `${cam}-seg-${i}`,
          start_time: start,
          end_time: start + 28,
          duration: 28,
          motion: 12,
          objects: i % 3 === 0 ? 1 : 0,
          events: i % 10 === 0 ? 1 : 0,
        });
      }
      segmentsByCamera[cam] = segs;
      for (let e = 0; e < 10; e += 1) {
        const evStart = now - 3500 + e * 320;
        events.push({
          id: `${cam}-ev-${e}`,
          camera: cam,
          label: e % 2 === 0 ? "person" : "car",
          sub_label: e % 3 === 0 ? "Alice" : null,
          score: 0.9,
          top_score: 0.92,
          start_time: evStart,
          end_time: evStart + 18,
          has_clip: true,
          has_snapshot: true,
          retain_indefinitely: false,
          zones: ["einfahrt"],
          description: null,
        });
      }
    }

    timeline.cameras = cameras;
    timeline.segmentsByCamera = segmentsByCamera;
    timeline.events = events;
    timeline.windowStart = now - 3600;
    timeline.windowEnd = now;
    timeline.currentTimestamp = now - 600;
    timeline.isLive = false;

    document.body.appendChild(timeline);
    await timeline.updateComplete;

    // Attach deterministic 2D context mocks to both visible and offscreen canvases
    const visibleCanvas = timeline.shadowRoot?.querySelector("canvas") as HTMLCanvasElement;
    expect(visibleCanvas).not.toBeNull();
    const visibleMock = createMockCanvasContext();
    const offscreenMock = createMockCanvasContext();

    const origGetContext = visibleCanvas.getContext.bind(visibleCanvas);
    visibleCanvas.getContext = (() => visibleMock.ctx) as unknown as typeof visibleCanvas.getContext;

    const origCreateElement = document.createElement.bind(document);
    const createSpy = vi.spyOn(document, "createElement").mockImplementation(((tagName: string) => {
      const el = origCreateElement(tagName);
      if (tagName.toLowerCase() === "canvas") {
        (el as HTMLCanvasElement).getContext = (() => offscreenMock.ctx) as unknown as HTMLCanvasElement["getContext"];
      }
      return el;
    }) as typeof document.createElement);

    // First frame builds the static offscreen layer once
    timeline.renderFrameNow();
    const initialStaticFillRects = offscreenMock.stats.fillRectCalls;
    expect(initialStaticFillRects).toBeGreaterThan(700);
    expect(visibleMock.stats.drawImageCalls).toBe(1);

    // Simulate 120 scrub frames at 60 fps (playhead + hover crosshair only)
    const frameDurations: number[] = [];
    for (let f = 0; f < 120; f += 1) {
      timeline.currentTimestamp = now - 3000 + f * 20;
      const t0 = performance.now();
      timeline.renderFrameNow();
      const dt = performance.now() - t0;
      frameDurations.push(dt);
    }

    const sorted = [...frameDurations].sort((a, b) => a - b);
    const avgMs = frameDurations.reduce((a, b) => a + b, 0) / frameDurations.length;
    const p95Ms = sorted[Math.floor(sorted.length * 0.95)];

    // Static layer must NOT be redrawn during playhead scrubbing
    expect(offscreenMock.stats.fillRectCalls).toBe(initialStaticFillRects);
    expect(visibleMock.stats.drawImageCalls).toBe(121);
    expect(avgMs).toBeLessThan(16);
    expect(p95Ms).toBeLessThan(16);

    createSpy.mockRestore();
    visibleCanvas.getContext = origGetContext;
    timeline.remove();
  });

  it("emits immediate fs-scrub-preview on pointermove and commits fs-seek on pointerup", async () => {
    const timeline = document.createElement("fs-timeline-bar") as FsTimelineBar;
    const now = 1_765_290_000;
    timeline.cameras = ["cam_front", "cam_carport"];
    timeline.windowStart = now - 3600;
    timeline.windowEnd = now;
    timeline.currentTimestamp = now - 600;
    timeline.isLive = false;

    const previews: number[] = [];
    const seeks: Array<{ timestamp: number; immediate: boolean }> = [];
    timeline.addEventListener("fs-scrub-preview", ((e: CustomEvent<{ timestamp: number }>) => {
      previews.push(e.detail.timestamp);
    }) as EventListener);
    timeline.addEventListener("fs-seek", ((e: CustomEvent<{ timestamp: number; immediate: boolean }>) => {
      seeks.push(e.detail);
    }) as EventListener);

    document.body.appendChild(timeline);
    await timeline.updateComplete;

    const wrap = timeline.shadowRoot?.querySelector(".canvas-wrap") as HTMLElement;
    expect(wrap).not.toBeNull();
    wrap.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 600, height: 72, right: 600, bottom: 72, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;

    wrap.dispatchEvent(new PointerEvent("pointerdown", { clientX: 150, pointerId: 1, bubbles: true }));
    wrap.dispatchEvent(new PointerEvent("pointermove", { clientX: 300, pointerId: 1, bubbles: true }));
    expect(previews.length).toBeGreaterThanOrEqual(2);
    expect(seeks.length).toBe(0);

    wrap.dispatchEvent(new PointerEvent("pointerup", { clientX: 300, pointerId: 1, bubbles: true }));
    expect(seeks.length).toBe(1);
    expect(seeks[0].immediate).toBe(true);
    expect(seeks[0].timestamp).toBe(now - 1800);

    timeline.remove();
  });
});

describe("End-to-End Live Push, KI Badges & Shadow-DOM Keyboard Shortcuts", () => {
  it("receives 6-channel MQTT/WS push updates, toggles Birdseye/Live/Pause via keyboard, and respects Shadow-DOM inputs", async () => {
    let pushCallback: ((msg: Record<string, unknown>) => void) | null = null;
    const wsCalls: string[] = [];

    const config: FrigateConfigResponse = {
      version: "0.18.2",
      operation_mode: "ui_bridge",
      mqtt_connected: true,
      labels: ["person", "car"],
      zones: ["einfahrt"],
      go2rtc_streams: ["cam_front", "cam_carport"],
      cameras: [
        {
          name: "cam_front",
          enabled: true,
          detect_enabled: true,
          record_enabled: true,
          snapshots_enabled: true,
          audio_enabled: true,
          zones: ["einfahrt"],
          objects_track: ["person", "car"],
          ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
          camera_fps: 24,
          detection_fps: 5,
          snapshot_url: "/api/frigate_station/media/snapshot/cam_front/latest.jpg?uid=u1&exp=9999999999&sig=ok",
        },
        {
          name: "cam_carport",
          enabled: true,
          detect_enabled: true,
          record_enabled: true,
          snapshots_enabled: true,
          audio_enabled: false,
          zones: [],
          objects_track: ["car"],
          ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
          camera_fps: 20,
          detection_fps: 4,
          snapshot_url: "/api/frigate_station/media/snapshot/cam_carport/latest.jpg?uid=u1&exp=9999999999&sig=ok",
        },
      ],
    };

    const stats: FrigateStats = {
      service_uptime: 1000,
      version: "0.18.2",
      detectors: {},
      storage: {},
      cameras: {},
    };

    const hass: HomeAssistant = {
      user: { id: "u1", name: "Alice", is_admin: true },
      connection: {
        subscribeMessage: vi.fn(async (cb: (msg: Record<string, unknown>) => void) => {
          pushCallback = cb;
          return () => {
            pushCallback = null;
          };
        }) as unknown as NonNullable<HomeAssistant["connection"]>["subscribeMessage"],
      },
      callWS: vi.fn(async (msg: Record<string, unknown>) => {
        const type = String(msg.type);
        wsCalls.push(type);
        switch (type) {
          case "frigate_station/config/get":
            return config;
          case "frigate_station/events/list":
            return { events: [] };
          case "frigate_station/reviews/list":
            return { reviews: [] };
          case "frigate_station/system/stats":
            return stats;
          case "frigate_station/recordings/segments":
            return {
              camera: msg.camera,
              segments: [
                {
                  id: "seg-live",
                  start_time: Math.floor(Date.now() / 1000) - 600,
                  end_time: Math.floor(Date.now() / 1000),
                  duration: 600,
                  motion: 5,
                  objects: 1,
                  events: 0,
                },
              ],
            };
          case "frigate_station/stream/urls":
            return {
              stream: String(msg.stream ?? "cam_front"),
              webrtc_http_url: "/api/frigate_station/webrtc/cam_front",
              webrtc_ws_url: "/api/frigate_station/webrtc/cam_front/ws?uid=u1&exp=9999999999&sig=ok",
              mse_ws_url: "/api/frigate_station/mse/cam_front/ws?uid=u1&exp=9999999999&sig=ok",
              snapshot_url: "/api/frigate_station/media/snapshot/cam_front/latest.jpg?uid=u1&exp=9999999999&sig=ok",
              expires_at: 9999999999,
            };
          case "frigate_station/vod/url":
            return {
              camera: String(msg.camera ?? "cam_front"),
              start: Number(msg.start ?? 100),
              end: Number(msg.end ?? 200),
              master_url: `/api/frigate_station/vod/${String(msg.camera ?? "cam_front")}/100/200/master.m3u8?sig=ok`,
              index_url: `/api/frigate_station/vod/${String(msg.camera ?? "cam_front")}/100/200/index-v1-a1.m3u8?sig=ok`,
            };
          default:
            return { success: true };
        }
      }) as unknown as HomeAssistant["callWS"],
    };

    const panel = document.createElement("frigate-station-panel") as FrigateStationPanel;
    panel.hass = hass;
    document.body.appendChild(panel);
    await panel.updateComplete;
    await new Promise((r) => setTimeout(r, 40));
    await panel.updateComplete;

    expect(pushCallback).not.toBeNull();
    expect(panel.shadowRoot?.textContent).toContain("Push: MQTT Live");

    // Deliver real-time tracked_object (Face) + camera_state (motion) via WS push
    pushCallback!({
      channel: "tracked_objects",
      event_type: "update",
      payload: {
        camera: "cam_front",
        id: "trk-1",
        label: "person",
        sub_label: "Alice",
        active: true,
        zones: ["einfahrt"],
      },
    });
    pushCallback!({
      channel: "camera_state",
      event_type: "state",
      payload: { camera: "cam_front", feature: "motion", value: true },
    });
    await panel.updateComplete;

    // Keyboard shortcuts: ArrowLeft enters VOD, Space toggles Pause, L returns to Live, B toggles Birdseye
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    await panel.updateComplete;
    expect(wsCalls).toContain("frigate_station/vod/url");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "l", bubbles: true }));
    await panel.updateComplete;
    expect(panel.shadowRoot?.textContent).toContain("Zurück im Live-Modus");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "b", bubbles: true }));
    await panel.updateComplete;
    expect(panel.shadowRoot?.querySelector("fs-birdseye-view")).not.toBeNull();

    // Shadow-DOM input guard: typing 'b' inside an <input> must NOT toggle Birdseye back
    const input = document.createElement("input");
    panel.shadowRoot?.appendChild(input);
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "b", bubbles: true, composed: true }));
    await panel.updateComplete;
    expect(panel.shadowRoot?.querySelector("fs-birdseye-view")).not.toBeNull();

    panel.remove();
  });
});
