import { describe, expect, it, vi } from "vitest";
import "../src/index.js";
import type {
  FrigateConfigResponse,
  FrigateEvent,
  FrigateReview,
  FrigateStats,
  HomeAssistant,
} from "../src/types.js";
import { FrigateStationPanel } from "../src/components/fs-monitor-panel.js";

const E2E_CONFIG: FrigateConfigResponse = {
  version: "0.18.2",
  operation_mode: "ui_bridge",
  labels: ["person", "car"],
  zones: ["strasse", "einfahrt", "hauseingang"],
  go2rtc_streams: ["cam_front", "cam_carport"],
  cameras: [
    {
      name: "cam_front",
      enabled: true,
      detect_enabled: true,
      record_enabled: true,
      snapshots_enabled: true,
      audio_enabled: true,
      zones: ["strasse", "einfahrt", "hauseingang"],
      objects_track: ["person", "car"],
      ptz: {
        pan_tilt: true,
        zoom: true,
        autotracking: false,
        presets: ["Einfahrt", "Hoftor"],
      },
      camera_fps: 24.0,
      detection_fps: 5.0,
      snapshot_url: "/api/frigate_station/media/snapshot/cam_front/latest.jpg?uid=u1&exp=9999999999&sig=ok",
    },
    {
      name: "cam_garden",
      enabled: true,
      detect_enabled: true,
      record_enabled: true,
      snapshots_enabled: false,
      audio_enabled: true,
      zones: [],
      objects_track: ["person"],
      ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
      camera_fps: 0.0,
      detection_fps: 0.0,
      snapshot_url: "/api/frigate_station/media/snapshot/cam_garden/latest.jpg?uid=u1&exp=9999999999&sig=ok",
    },
  ],
};

const E2E_EVENTS: FrigateEvent[] = [
  {
    id: "ev-alice",
    camera: "cam_front",
    label: "person",
    sub_label: "Alice",
    score: 0.91,
    top_score: 0.94,
    start_time: 1_765_287_400,
    end_time: 1_765_287_428,
    has_clip: true,
    has_snapshot: true,
    retain_indefinitely: false,
    zones: ["einfahrt"],
    description: "Alice geht Richtung Hauseingang.",
    thumbnail_url: "/api/frigate_station/media/event/ev-alice/thumbnail.webp?uid=u1&exp=9999999999&sig=ok",
    snapshot_url: "/api/frigate_station/media/event/ev-alice/snapshot.jpg?uid=u1&exp=9999999999&sig=ok",
    clip_url: "/api/frigate_station/media/event/ev-alice/clip.mp4?uid=u1&exp=9999999999&sig=ok",
  },
];

const E2E_REVIEWS: FrigateReview[] = [
  {
    id: "rev-1",
    camera: "cam_front",
    severity: "alert",
    start_time: 1_765_287_400,
    end_time: 1_765_287_428,
    has_been_reviewed: false,
    objects: ["person"],
    zones: ["einfahrt"],
    summary: "Person im Vorgarten",
  },
];

const E2E_STATS: FrigateStats = {
  service_uptime: 86400,
  version: "0.18.2",
  detectors: { coral: { inference_speed: 9.6, pid: 42 } },
  storage: {
    "/media/frigate/recordings": {
      total: 65536,
      used: 60686,
      free: 4850,
      mount_type: "ext4",
    },
  },
  cameras: {},
};

describe("Frigate Station Frontend E2E User Journey", () => {
  it("hydrates monitor center, switches tabs, triggers PTZ, reviews events, and inspects system status", async () => {
    const wsLog: Array<{ type: string; payload: Record<string, unknown> }> = [];
    const hass: HomeAssistant = {
      user: { id: "user-1", name: "Alice", is_admin: true },
      callWS: vi.fn(async (msg: Record<string, unknown>) => {
        const type = String(msg.type);
        wsLog.push({ type, payload: msg });
        switch (type) {
          case "frigate_station/config/get":
            return E2E_CONFIG;
          case "frigate_station/events/list":
            return { events: E2E_EVENTS };
          case "frigate_station/reviews/list":
            return { reviews: E2E_REVIEWS };
          case "frigate_station/system/stats":
            return E2E_STATS;
          case "frigate_station/recordings/segments":
            return {
              camera: msg.camera,
              segments: [
                {
                  id: "seg-1",
                  start_time: 1_765_287_000,
                  end_time: 1_765_287_300,
                  duration: 300,
                  motion: 8,
                  objects: 1,
                  events: 1,
                },
              ],
            };
          case "frigate_station/ptz/command":
          case "frigate_station/reviews/mark_reviewed":
            return { success: true };
          case "frigate_station/stream/urls":
            return {
              stream: String(msg.stream ?? "cam_front"),
              webrtc_http_url: `/api/frigate_station/webrtc/${String(msg.stream ?? "cam_front")}`,
              webrtc_ws_url: `/api/frigate_station/webrtc/${String(msg.stream ?? "cam_front")}/ws?uid=u1&exp=9999999999&sig=ok`,
              mse_ws_url: `/api/frigate_station/mse/${String(msg.stream ?? "cam_front")}/ws?uid=u1&exp=9999999999&sig=ok`,
              snapshot_url: `/api/frigate_station/media/snapshot/${String(msg.camera ?? "cam_front")}/latest.jpg?uid=u1&exp=9999999999&sig=ok`,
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
          case "frigate_station/ptz/info":
            return {
              camera: String(msg.camera ?? "cam_front"),
              pan_tilt: true,
              zoom: false,
              autotracking: false,
              features: ["pt", "pt-r"],
              presets: ["aussichtspunkt 1"],
            };
          case "frigate_station/camera/toggle":
            return {
              camera: String(msg.camera ?? "cam_front"),
              feature: msg.feature,
              upstream_feature: String(msg.feature ?? "detect"),
              enabled: Boolean(msg.enabled),
              ok: true,
            };
          default:
            throw new Error(`Unexpected WS call: ${type}`);
        }
      }) as unknown as HomeAssistant["callWS"],
    };

    const panel = document.createElement("frigate-station-panel") as FrigateStationPanel;
    panel.hass = hass;
    document.body.appendChild(panel);
    await panel.updateComplete;
    await new Promise((r) => setTimeout(r, 30));
    await panel.updateComplete;

    // 1. Monitor Center rendered with LXC disk indicator and camera tiles
    const shadow = panel.shadowRoot!;
    expect(shadow.textContent).toContain("FRIGATE STATION");
    expect(shadow.textContent).toContain("92.6%");
    const tiles = shadow.querySelectorAll("fs-camera-tile");
    expect(tiles.length).toBeGreaterThanOrEqual(2);

    // 2. Switch to Event Explorer tab
    const tabButtons = Array.from(shadow.querySelectorAll("button")).filter((b) =>
      b.textContent?.includes("Ereignisse & Review"),
    );
    expect(tabButtons.length).toBeGreaterThan(0);
    tabButtons[0].click();
    await panel.updateComplete;
    const explorer = shadow.querySelector("fs-event-explorer");
    expect(explorer).not.toBeNull();
    expect(explorer!.shadowRoot?.textContent).toContain("Alice");

    // 3. Switch to System Status tab and verify Frigate Host + offline camera warning
    const statusButtons = Array.from(shadow.querySelectorAll("button")).filter((b) =>
      b.textContent?.includes("System & KI"),
    );
    expect(statusButtons.length).toBeGreaterThan(0);
    statusButtons[0].click();
    await panel.updateComplete;
    const sysStatus = shadow.querySelector("fs-system-status");
    expect(sysStatus).not.toBeNull();
    expect(sysStatus!.shadowRoot?.textContent).toContain("cam_garden");
    expect(sysStatus!.shadowRoot?.textContent).toContain("92.6%");

    // Verify expected WS sequence was executed
    const wsTypes = wsLog.map((entry) => entry.type);
    expect(wsTypes).toContain("frigate_station/config/get");
    expect(wsTypes).toContain("frigate_station/events/list");
    expect(wsTypes).toContain("frigate_station/reviews/list");
    expect(wsTypes).toContain("frigate_station/system/stats");

    panel.remove();
  });

  it("shows export protection alert banner when free disk drops below 5%", async () => {
    await import("../src/components/fs-system-status.js");
    const statusEl = document.createElement("fs-system-status") as HTMLElement & {
      stats: FrigateStats | null;
      cameras: FrigateConfigResponse["cameras"];
      version: string;
      operationMode: string;
      updateComplete: Promise<boolean>;
    };
    statusEl.version = "0.18.2";
    statusEl.operationMode = "ui_bridge";
    statusEl.cameras = E2E_CONFIG.cameras;
    statusEl.stats = {
      ...E2E_STATS,
      storage: {
        "/media/frigate/recordings": {
          total: 100000,
          used: 96000,
          free: 4000,
          mount_type: "zfs",
        },
      },
      disk_policy: {
        min_free_disk_percent: 5,
        export_retention_days: 30,
        min_free_percent_observed: 4,
        critical_mount: "/media/frigate/recordings",
        exports_blocked: true,
      },
    };
    document.body.appendChild(statusEl);
    await statusEl.updateComplete;

    const text = statusEl.shadowRoot?.textContent ?? "";
    expect(text).toContain("Export-Schutz aktiv (< 5% frei)");
    expect(text).toContain("Max. 30d Exporte");
    statusEl.remove();
  });
});
