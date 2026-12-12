import { beforeEach, describe, expect, it, vi } from "vitest";
import "../src/index.js";
import type {
  FrigateConfigResponse,
  FrigateEvent,
  FrigateReview,
  FrigateStats,
  HomeAssistant,
} from "../src/types.js";
import { FrigateStationCameraCard } from "../src/cards/fs-camera-card.js";
import { FrigateStationEventsCard } from "../src/cards/fs-events-card.js";
import { FsCameraTile } from "../src/components/fs-camera-tile.js";
import { FsEventExplorer } from "../src/components/fs-event-explorer.js";
import { FrigateStationPanel } from "../src/components/fs-monitor-panel.js";

const MOCK_CONFIG: FrigateConfigResponse = {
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
      snapshot_url: "/api/frigate_station/media/snapshot/cam_front/latest.jpg?sig=ok",
    },
    {
      name: "cam_carport",
      enabled: true,
      detect_enabled: true,
      record_enabled: true,
      snapshots_enabled: true,
      audio_enabled: true,
      zones: ["strasse", "einfahrt"],
      objects_track: ["person", "car"],
      ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
      camera_fps: 20.0,
      detection_fps: 5.0,
      snapshot_url: "/api/frigate_station/media/snapshot/cam_carport/latest.jpg?sig=ok",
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
      snapshot_url: "/api/frigate_station/media/snapshot/cam_garden/latest.jpg?sig=ok",
    },
    {
      name: "cam_shed",
      enabled: false,
      detect_enabled: false,
      record_enabled: false,
      snapshots_enabled: false,
      audio_enabled: false,
      zones: [],
      objects_track: ["person"],
      ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
      camera_fps: 0.0,
      detection_fps: 0.0,
      snapshot_url: "/api/frigate_station/media/snapshot/cam_shed/latest.jpg?sig=ok",
    },
  ],
};

const MOCK_EVENTS: FrigateEvent[] = [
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
    zones: ["strasse", "einfahrt", "hauseingang"],
    description: "Alice geht Richtung Hauseingang.",
    thumbnail_url: "/api/frigate_station/media/event/ev-alice/thumbnail.webp?sig=ok",
    snapshot_url: "/api/frigate_station/media/event/ev-alice/snapshot.jpg?sig=ok",
    clip_url: "/api/frigate_station/media/event/ev-alice/clip.mp4?sig=ok",
  },
  {
    id: "ev-car-a",
    camera: "cam_carport",
    label: "car",
    sub_label: "Car-A",
    score: 0.96,
    top_score: 0.97,
    start_time: 1_765_287_100,
    end_time: 1_765_287_141,
    has_clip: true,
    has_snapshot: true,
    retain_indefinitely: true,
    zones: ["strasse", "einfahrt"],
    description: "Fahrzeug Car-A parkt im Carport.",
    thumbnail_url: "/api/frigate_station/media/event/ev-car-a/thumbnail.webp?sig=ok",
    snapshot_url: "/api/frigate_station/media/event/ev-car-a/snapshot.jpg?sig=ok",
    clip_url: "/api/frigate_station/media/event/ev-car-a/clip.mp4?sig=ok",
  },
];

const MOCK_REVIEWS: FrigateReview[] = [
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

const MOCK_STATS: FrigateStats = {
  service_uptime: 86400,
  version: "0.18.2",
  detectors: { coral: { inference_speed: 9.8, pid: 42 } },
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

function createMockHass(isAdmin = true) {
  const callWS = vi.fn(async (msg: Record<string, unknown>) => {
    switch (msg.type) {
      case "frigate_station/config/get":
        return MOCK_CONFIG;
      case "frigate_station/events/list":
        return { events: MOCK_EVENTS };
      case "frigate_station/reviews/list":
        return { reviews: MOCK_REVIEWS };
      case "frigate_station/system/stats":
        return MOCK_STATS;
      case "frigate_station/recordings/segments":
        return {
          camera: msg.camera,
          segments: [
            {
              id: "seg-1",
              start_time: 1_765_287_000,
              end_time: 1_765_287_500,
              duration: 500,
              motion: 10,
              objects: 2,
              events: 1,
            },
          ],
        };
      case "frigate_station/ptz/command":
        return { camera: msg.camera, action: msg.action, ok: true };
      case "frigate_station/events/retain":
        return { event_id: msg.event_id, retain: msg.retain };
      case "frigate_station/reviews/mark_reviewed":
        return { updated: (msg.review_ids as string[]).length };
      default:
        return {};
    }
  });
  const hass: HomeAssistant = {
    user: { id: "user-1", name: "Alice", is_admin: isAdmin },
    callWS: callWS as HomeAssistant["callWS"],
  };
  return { hass, callWS };
}

async function flushUpdates(el: { updateComplete: Promise<boolean> }): Promise<void> {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
}

describe("Frigate Station UI components", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("renders Monitor Center 2x2 grid, storage alert banner (92.6%), and offline diagnosis", async () => {
    const { hass } = createMockHass();
    const panel = document.createElement("frigate-station-panel") as FrigateStationPanel;
    panel.hass = hass;
    document.body.appendChild(panel);
    await flushUpdates(panel);

    const tiles = panel.shadowRoot?.querySelectorAll("fs-camera-tile");
    expect(tiles?.length).toBe(4);

    const banner = panel.shadowRoot?.querySelector(".fs-banner");
    expect(banner?.textContent).toContain("92.6%");

    // Offline camera cam_garden shows diagnostic overlay
    const gardenTile = tiles?.[2] as FsCameraTile;
    await flushUpdates(gardenTile);
    expect(gardenTile.shadowRoot?.textContent).toContain("cam_garden nicht erreichbar");
  });

  it("toggles PTZ overlay and dispatches PTZ commands on cam_front", async () => {
    const tile = document.createElement("fs-camera-tile") as FsCameraTile;
    tile.camera = MOCK_CONFIG.cameras[0];
    document.body.appendChild(tile);
    await flushUpdates(tile);

    const ptzHandler = vi.fn();
    tile.addEventListener("fs-ptz-command", ptzHandler);

    const toolbar = tile.shadowRoot?.querySelector('[role="toolbar"]');
    expect(toolbar).not.toBeNull();

    const ptzToggle = Array.from(
      tile.shadowRoot?.querySelectorAll("button") ?? [],
    ).find((b) => b.textContent?.includes("PTZ"));
    expect(ptzToggle?.getAttribute("aria-pressed")).toBe("false");
    ptzToggle?.click();
    await flushUpdates(tile);

    expect(ptzToggle?.getAttribute("aria-pressed")).toBe("true");
    const upBtn = tile.shadowRoot?.querySelector(
      'button[aria-label="PTZ hoch"]',
    ) as HTMLButtonElement | null;
    expect(upBtn).not.toBeNull();
    upBtn?.click();

    expect(ptzHandler).toHaveBeenCalledTimes(1);
    expect(ptzHandler.mock.calls[0][0].detail).toEqual({
      camera: "cam_front",
      action: "move",
      direction: "up",
      preset: undefined,
    });
  });

  it("plays an event clip inline inside Monitor Center player on 1-click", async () => {
    const { hass } = createMockHass();
    const panel = document.createElement("frigate-station-panel") as FrigateStationPanel;
    panel.hass = hass;
    document.body.appendChild(panel);
    await flushUpdates(panel);

    const playBtn = Array.from(
      panel.shadowRoot?.querySelectorAll<HTMLButtonElement>(".drawer button") ?? [],
    ).find((b) => b.textContent?.includes("Im Player"));
    expect(playBtn).not.toBeUndefined();
    playBtn?.click();
    await flushUpdates(panel);

    const tile = panel.shadowRoot?.querySelector("fs-camera-tile") as FsCameraTile;
    await flushUpdates(tile);
    const video = tile.shadowRoot?.querySelector("video");
    expect(video).not.toBeNull();
    expect(video?.getAttribute("src")).toBe(MOCK_EVENTS[0].clip_url);
  });

  it("filters events safely and escapes XSS payloads in GenAI descriptions & sub_labels", async () => {
    const explorer = document.createElement("fs-event-explorer") as FsEventExplorer;
    const xssPayload = '<img src=x onerror="window.__xss=1">';
    explorer.cameras = MOCK_CONFIG.cameras;
    explorer.labels = MOCK_CONFIG.labels;
    explorer.zones = MOCK_CONFIG.zones;
    explorer.reviews = MOCK_REVIEWS;
    explorer.events = [
      {
        ...MOCK_EVENTS[0],
        sub_label: xssPayload,
        description: `Summary ${xssPayload}`,
      },
      MOCK_EVENTS[1],
    ];
    document.body.appendChild(explorer);
    await flushUpdates(explorer);

    // Ensure no injected <img src="x"> exists anywhere in the shadow DOM
    const imgs = Array.from(explorer.shadowRoot?.querySelectorAll("img") ?? []);
    expect(imgs.every((img) => img.getAttribute("src")?.startsWith("/api/frigate_station/"))).toBe(true);
    expect((window as unknown as { __xss?: number }).__xss).toBeUndefined();
    expect(explorer.shadowRoot?.textContent).toContain(xssPayload);

    // Filter by search input
    const search = explorer.shadowRoot?.querySelector(
      "input[type='search']",
    ) as HTMLInputElement;
    search.value = "Car-A";
    search.dispatchEvent(new Event("input"));
    await flushUpdates(explorer);

    const cards = explorer.shadowRoot?.querySelectorAll(".event-card");
    expect(cards?.length).toBe(1);
    expect(cards?.[0]?.textContent).toContain("Car-A");
  });

  it("renders Lovelace Camera Card with inline recordings drawer and Events Card", async () => {
    const { hass } = createMockHass();
    const camCard = document.createElement(
      "frigate-station-camera-card",
    ) as FrigateStationCameraCard;
    camCard.setConfig(FrigateStationCameraCard.getStubConfig());
    camCard.hass = hass;
    document.body.appendChild(camCard);
    await flushUpdates(camCard);

    const tile = camCard.shadowRoot?.querySelector("fs-camera-tile") as FsCameraTile;
    await flushUpdates(tile);
    const recordingsBtn = Array.from(
      tile.shadowRoot?.querySelectorAll("button") ?? [],
    ).find((b) => b.textContent?.includes("Aufnahmen"));
    recordingsBtn?.click();
    await flushUpdates(camCard);

    const inlineDrawer = camCard.shadowRoot?.querySelector(".inline-drawer");
    expect(inlineDrawer?.textContent).toContain("Direkt-Aufnahmen");

    const evCard = document.createElement(
      "frigate-station-events-card",
    ) as FrigateStationEventsCard;
    evCard.setConfig(FrigateStationEventsCard.getStubConfig());
    evCard.hass = hass;
    document.body.appendChild(evCard);
    await flushUpdates(evCard);

    expect(evCard.shadowRoot?.querySelectorAll(".event-row").length).toBe(2);
  });
});
