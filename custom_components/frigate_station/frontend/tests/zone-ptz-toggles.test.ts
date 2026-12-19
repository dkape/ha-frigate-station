import { beforeEach, describe, expect, it, vi } from "vitest";
import "../src/index.js";
import type { FsCameraTile } from "../src/components/fs-camera-tile.js";
import type { FrigateStationPanel } from "../src/components/fs-monitor-panel.js";
import type { FsQuickToggles } from "../src/components/fs-quick-toggles.js";
import {
  computePolygonCentroid,
  type FsZoneOverlay,
} from "../src/components/fs-zone-overlay.js";
import type {
  CameraMetadata,
  FrigateConfigResponse,
  FrigateEvent,
  FrigateStats,
  HomeAssistant,
  WsPushMessage,
} from "../src/types.js";

const ZONE_DEFS = [
  {
    name: "strasse",
    points: [
      [0.0, 0.0],
      [1.0, 0.0],
      [1.0, 0.25],
      [0.0, 0.25],
    ] as Array<[number, number]>,
    color: [255, 127, 14] as [number, number, number],
    objects: ["car"],
  },
  {
    name: "einfahrt",
    points: [
      [0.1, 0.25],
      [0.9, 0.25],
      [0.9, 0.7],
      [0.1, 0.7],
    ] as Array<[number, number]>,
    color: [31, 119, 180] as [number, number, number],
    objects: ["person", "car"],
  },
  {
    name: "hauseingang",
    points: [
      [0.2, 0.7],
      [0.8, 0.7],
      [0.8, 0.98],
      [0.2, 0.98],
    ] as Array<[number, number]>,
    color: [44, 160, 44] as [number, number, number],
    objects: ["person"],
  },
];

const CAM_VORNE: CameraMetadata = {
  name: "cam_front",
  enabled: true,
  detect_enabled: true,
  record_enabled: true,
  snapshots_enabled: true,
  audio_enabled: true,
  review_alerts_enabled: true,
  zones: ["strasse", "einfahrt", "hauseingang"],
  zone_definitions: ZONE_DEFS,
  objects_track: ["person", "car"],
  ptz: {
    pan_tilt: true,
    zoom: true,
    autotracking: false,
    presets: ["fallback_preset"],
  },
  camera_fps: 24,
  detection_fps: 5,
  snapshot_url: "/api/frigate_station/media/snapshot/cam_front/latest.jpg?uid=u1&exp=9999999999&sig=ok",
};

const CAM_GARTEN: CameraMetadata = {
  name: "cam_garden",
  enabled: true,
  detect_enabled: true,
  record_enabled: true,
  snapshots_enabled: false,
  audio_enabled: false,
  review_alerts_enabled: false,
  zones: [],
  zone_definitions: [],
  objects_track: ["person"],
  ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
  camera_fps: 0,
  detection_fps: 0,
  snapshot_url: "/api/frigate_station/media/snapshot/cam_garden/latest.jpg?uid=u1&exp=9999999999&sig=ok",
};

const EVENTS: FrigateEvent[] = [
  {
    id: "ev-strasse",
    camera: "cam_front",
    label: "car",
    sub_label: "Kombi",
    score: 0.9,
    top_score: 0.92,
    start_time: 1_765_287_100,
    end_time: 1_765_287_120,
    has_clip: true,
    has_snapshot: true,
    retain_indefinitely: false,
    zones: ["strasse"],
    description: "Auto auf Strasse",
  },
  {
    id: "ev-einfahrt",
    camera: "cam_front",
    label: "person",
    sub_label: "Alice",
    score: 0.94,
    top_score: 0.96,
    start_time: 1_765_287_400,
    end_time: 1_765_287_428,
    has_clip: true,
    has_snapshot: true,
    retain_indefinitely: false,
    zones: ["einfahrt", "hauseingang"],
    description: "Alice in Einfahrt",
  },
];

const STATS: FrigateStats = {
  service_uptime: 1000,
  version: "0.18.2",
  detectors: {},
  storage: {},
  cameras: {},
};

async function flush(el: { updateComplete: Promise<boolean> }): Promise<void> {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
}

describe("Interactive SVG zone overlay, dynamic ONVIF PTZ presets & 5 quick toggles", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("computes clamped polygon centroids and renders interactive accessible SVG zones without unsafeHTML", async () => {
    const [edgeCx, edgeCy] = computePolygonCentroid([
      [0.0, 0.0],
      [0.05, 0.0],
      [0.05, 0.03],
    ]);
    expect(edgeCx).toBeGreaterThanOrEqual(80);
    expect(edgeCy).toBeGreaterThanOrEqual(50);

    const overlay = document.createElement("fs-zone-overlay") as FsZoneOverlay;
    overlay.camera = "cam_front";
    overlay.zones = ZONE_DEFS;
    overlay.highlightedZones = ["einfahrt"];
    overlay.visible = true;

    const selectedEvents: CustomEvent[] = [];
    overlay.addEventListener("fs-zone-select", (ev) =>
      selectedEvents.push(ev as CustomEvent),
    );
    document.body.appendChild(overlay);
    await flush(overlay);

    const groups = overlay.shadowRoot?.querySelectorAll("g.zone-group");
    expect(groups?.length).toBe(3);
    expect(overlay.shadowRoot?.textContent).toContain("strasse");
    expect(overlay.shadowRoot?.textContent).toContain("einfahrt");
    expect(overlay.shadowRoot?.textContent).toContain("hauseingang");

    const einfahrtGroup = overlay.shadowRoot?.querySelector(
      'g[data-zone="einfahrt"]',
    ) as SVGGElement;
    expect(einfahrtGroup.classList.contains("zone-group--live")).toBe(true);
    expect(einfahrtGroup.getAttribute("tabindex")).toBe("0");

    einfahrtGroup.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
    expect(selectedEvents).toHaveLength(1);
    expect(selectedEvents[0].detail).toEqual({
      camera: "cam_front",
      zone: "einfahrt",
      selected: true,
    });
  });

  it("filters Monitor Panel event drawer on fs-zone-select and syncs MQTT camera_state & live zone highlights", async () => {
    let pushCallback: ((msg: WsPushMessage) => void) | null = null;
    const cfg: FrigateConfigResponse = {
      version: "0.18.2",
      operation_mode: "ui_bridge",
      labels: ["person", "car"],
      zones: ["strasse", "einfahrt", "hauseingang"],
      go2rtc_streams: ["cam_front", "cam_front_sub"],
      cameras: [CAM_VORNE, CAM_GARTEN],
    };

    const hass: HomeAssistant = {
      user: { id: "alice", name: "Alice", is_admin: true },
      connection: {
        subscribeMessage: vi.fn(async (cb) => {
          pushCallback = cb as (msg: WsPushMessage) => void;
          return () => undefined;
        }),
      },
      callWS: vi.fn(async (msg: Record<string, unknown>) => {
        switch (msg.type) {
          case "frigate_station/config/get":
            return cfg;
          case "frigate_station/events/list":
            return { events: EVENTS };
          case "frigate_station/reviews/list":
            return { reviews: [] };
          case "frigate_station/system/stats":
            return STATS;
          case "frigate_station/recordings/segments":
            return { camera: msg.camera, segments: [] };
          case "frigate_station/stream/urls":
            return {
              stream: String(msg.stream),
              webrtc_http_url: "/api/frigate_station/webrtc/cam_front_sub",
              webrtc_ws_url: "/api/frigate_station/webrtc/cam_front_sub/ws?uid=u1&exp=9999999999&sig=ok",
              mse_ws_url: "/api/frigate_station/mse/cam_front_sub/ws?uid=u1&exp=9999999999&sig=ok",
              snapshot_url: CAM_VORNE.snapshot_url,
              expires_at: 9999999999,
            };
          default:
            return {};
        }
      }) as unknown as HomeAssistant["callWS"],
    };

    const panel = document.createElement("frigate-station-panel") as FrigateStationPanel;
    panel.hass = hass;
    document.body.appendChild(panel);
    await flush(panel);

    expect(pushCallback).not.toBeNull();
    expect(panel.shadowRoot?.querySelectorAll(".drawer-item").length).toBe(2);

    // Emit zone selection from tile overlay -> filters drawer to "einfahrt"
    const tile = panel.shadowRoot?.querySelector("fs-camera-tile") as FsCameraTile;
    tile.dispatchEvent(
      new CustomEvent("fs-zone-select", {
        detail: { camera: "cam_front", zone: "einfahrt", selected: true },
        bubbles: true,
        composed: true,
      }),
    );
    await flush(panel);
    const filteredItems = panel.shadowRoot?.querySelectorAll(".drawer-item");
    expect(filteredItems?.length).toBe(1);
    expect(filteredItems?.[0]?.textContent).toContain("Alice");

    // Reset zone filter
    const resetBtn = panel.shadowRoot?.querySelector(
      'button[aria-label="Zonenfilter zurücksetzen"]',
    ) as HTMLButtonElement;
    resetBtn.click();
    await flush(panel);
    expect(panel.shadowRoot?.querySelectorAll(".drawer-item").length).toBe(2);

    // MQTT camera_state push updates all 5 quick toggles on the tile
    pushCallback!({
      channel: "camera_state",
      payload: { camera: "cam_front", feature: "review_alerts", value: false },
    });
    await flush(panel);
    await flush(tile);
    const toggles = tile.shadowRoot?.querySelector("fs-quick-toggles") as FsQuickToggles;
    await flush(toggles);
    const alertsBtn = toggles.shadowRoot?.querySelector(
      'button[data-feature="alerts"]',
    ) as HTMLButtonElement;
    expect(alertsBtn.getAttribute("aria-pressed")).toBe("false");

    // Live event push highlights zone on <fs-zone-overlay>
    pushCallback!({
      channel: "events",
      payload: {
        id: "ev-live-1",
        camera: "cam_front",
        label: "person",
        sub_label: null,
        score: 0.9,
        top_score: 0.9,
        start_time: 1_765_287_500,
        end_time: null,
        has_clip: false,
        has_snapshot: true,
        retain_indefinitely: false,
        zones: ["hauseingang"],
        description: null,
      },
    });
    await flush(panel);
    await flush(tile);
    const overlay = tile.shadowRoot?.querySelector("fs-zone-overlay") as FsZoneOverlay;
    expect(overlay.highlightedZones).toEqual(["hauseingang"]);

    panel.remove();
  });

  it("lazy-loads dynamic ONVIF PTZ presets ('aussichtspunkt 1') with 60s cache, hides zoom when unsupported, and supports press-and-hold", async () => {
    const callWS = vi.fn(async (msg: Record<string, unknown>) => {
      if (msg.type === "frigate_station/ptz/info") {
        return {
          camera: "cam_front",
          pan_tilt: true,
          zoom: false,
          autotracking: false,
          features: ["pt", "pt-r"],
          presets: ["aussichtspunkt 1"],
        };
      }
      if (msg.type === "frigate_station/stream/urls") {
        return {
          stream: "cam_front_sub",
          webrtc_http_url: "/api/frigate_station/webrtc/cam_front_sub",
          webrtc_ws_url: "/api/frigate_station/webrtc/cam_front_sub/ws?uid=u1&exp=9999999999&sig=ok",
          mse_ws_url: "/api/frigate_station/mse/cam_front_sub/ws?uid=u1&exp=9999999999&sig=ok",
          snapshot_url: CAM_VORNE.snapshot_url,
          expires_at: 9999999999,
        };
      }
      return {};
    });

    const hass: HomeAssistant = {
      user: { id: "alice", name: "Alice", is_admin: true },
      callWS: callWS as unknown as HomeAssistant["callWS"],
    };

    const tile = document.createElement("fs-camera-tile") as FsCameraTile;
    tile.hass = hass;
    tile.camera = CAM_VORNE;
    tile.go2rtcStreams = ["cam_front", "cam_front_sub"];
    document.body.appendChild(tile);
    await flush(tile);

    // No ptz/info call before PTZ overlay is opened (lazy loading)
    expect(
      callWS.mock.calls.filter((c) => c[0].type === "frigate_station/ptz/info"),
    ).toHaveLength(0);

    const ptzHandler = vi.fn();
    tile.addEventListener("fs-ptz-command", ptzHandler);

    const ptzToggle = tile.shadowRoot?.querySelector(
      'button[data-action="ptz-toggle"]',
    ) as HTMLButtonElement;
    ptzToggle.click();
    await flush(tile);

    // Loaded ptz/info once; zoom hidden (zoom=false), dynamic preset rendered
    expect(
      callWS.mock.calls.filter((c) => c[0].type === "frigate_station/ptz/info"),
    ).toHaveLength(1);
    expect(tile.shadowRoot?.querySelector('button[aria-label="Zoom rein"]')).toBeNull();
    const presetBtn = Array.from(
      tile.shadowRoot?.querySelectorAll(".ptz-presets button") ?? [],
    ).find((b) => b.textContent?.includes("aussichtspunkt 1")) as HTMLButtonElement;
    expect(presetBtn).not.toBeUndefined();
    presetBtn.click();
    expect(ptzHandler).toHaveBeenCalledWith(
      expect.objectContaining({
        detail: expect.objectContaining({
          camera: "cam_front",
          action: "preset",
          preset: "aussichtspunkt 1",
        }),
      }),
    );

    // Press-and-hold emits move on pointerdown and stop on pointerup
    const rightBtn = tile.shadowRoot?.querySelector(
      'button[aria-label="PTZ rechts"]',
    ) as HTMLButtonElement;
    rightBtn.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 1 }),
    );
    rightBtn.dispatchEvent(
      new PointerEvent("pointerup", { bubbles: true, button: 0, pointerId: 1 }),
    );
    expect(ptzHandler.mock.calls.slice(-2).map((c) => c[0].detail)).toEqual([
      { camera: "cam_front", action: "move", direction: "right", preset: undefined },
      { camera: "cam_front", action: "stop", direction: undefined, preset: undefined },
    ]);

    // Close with Escape and reopen -> 60s cache avoids duplicate ptz/info WS call
    const overlayEl = tile.shadowRoot?.querySelector(".ptz-overlay") as HTMLElement;
    overlayEl.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await flush(tile);
    expect(tile.shadowRoot?.querySelector(".ptz-overlay")).toBeNull();

    ptzToggle.click();
    await flush(tile);
    expect(
      callWS.mock.calls.filter((c) => c[0].type === "frigate_station/ptz/info"),
    ).toHaveLength(1);

    tile.remove();
  });

  it("renders all 5 quick toggles (detect, record, snapshots, audio, alerts) and disables zones button when empty", async () => {
    const tile = document.createElement("fs-camera-tile") as FsCameraTile;
    tile.camera = CAM_GARTEN;
    document.body.appendChild(tile);
    await flush(tile);

    const toggles = tile.shadowRoot?.querySelector("fs-quick-toggles") as FsQuickToggles;
    await flush(toggles);
    const features = Array.from(
      toggles.shadowRoot?.querySelectorAll("button[data-feature]") ?? [],
    ).map((b) => b.getAttribute("data-feature"));
    expect(features).toEqual(["detect", "record", "snapshots", "audio", "alerts"]);

    const zonesBtn = Array.from(
      tile.shadowRoot?.querySelectorAll(".dock button") ?? [],
    ).find((b) => b.textContent?.includes("Keine Zonen"));
    expect(zonesBtn?.getAttribute("aria-disabled")).toBe("true");
  });
});
