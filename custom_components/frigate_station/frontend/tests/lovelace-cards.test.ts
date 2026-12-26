import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/index.js";
import {
  FrigateStationCameraCard,
  FrigateStationCameraCardEditor,
  FrigateStationEventsCard,
  FrigateStationEventsCardEditor,
  FrigateStationStatusCard,
  FrigateStationStatusCardEditor,
  FsBottomSheet,
  deriveStatusSummary,
} from "../src/index.js";
import { obsidianThemeStyles } from "../src/styles/tokens.js";
import type {
  FrigateConfigResponse,
  FrigateEvent,
  FrigateStats,
  HomeAssistant,
} from "../src/types.js";

const MOCK_CONFIG: FrigateConfigResponse = {
  version: "0.18.2",
  operation_mode: "ui_bridge",
  labels: ["person", "car", "dog"],
  zones: ["einfahrt", "garten"],
  go2rtc_streams: ["cam_front"],
  cameras: [
    {
      name: "cam_front",
      enabled: true,
      detect_enabled: true,
      record_enabled: true,
      snapshots_enabled: true,
      audio_enabled: true,
      review_alerts_enabled: true,
      zones: ["einfahrt"],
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
      name: "cam_garden",
      enabled: false,
      detect_enabled: false,
      record_enabled: false,
      snapshots_enabled: false,
      audio_enabled: false,
      zones: ["garten"],
      objects_track: ["person"],
      ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
      camera_fps: 0,
      detection_fps: 0,
    },
  ],
};

const MOCK_STATS: FrigateStats = {
  service_uptime: 93600,
  version: "0.18.2",
  detectors: {
    coral: {
      inference_speed: 11.4,
      pid: 412,
    },
  },
  storage: {
    "/media/frigate/recordings": {
      total: 1000 * 1024,
      used: 930 * 1024,
      free: 70 * 1024,
      mount_type: "ext4",
    },
  },
  cameras: {},
  disk_policy: {
    min_free_disk_percent: 10,
    export_retention_days: 14,
    min_free_percent_observed: 7.0,
    critical_mount: "/media/frigate/recordings",
    exports_blocked: true,
  },
};

const MOCK_EVENTS: FrigateEvent[] = [
  {
    id: "ev-1",
    camera: "cam_front",
    label: "person",
    sub_label: null,
    score: 0.91,
    top_score: 0.94,
    start_time: 1735000000,
    end_time: 1735000015,
    has_clip: true,
    has_snapshot: true,
    retain_indefinitely: false,
    zones: ["einfahrt"],
    description: null,
    thumbnail_url: "/api/frigate_station/media/event/ev-1/thumbnail.jpg?sig=ok",
    clip_url: "/api/frigate_station/media/event/ev-1/clip.mp4?sig=ok",
  },
];

function createMockHass(
  overrides: Partial<{
    stats: FrigateStats;
    config: FrigateConfigResponse;
    events: FrigateEvent[];
  }> = {},
): HomeAssistant & { calls: Array<Record<string, unknown>> } {
  const calls: Array<Record<string, unknown>> = [];
  return {
    calls,
    user: { id: "u1", name: "Alice", is_admin: true },
    callWS: vi.fn(async (msg: Record<string, unknown>) => {
      calls.push(msg);
      switch (msg.type) {
        case "frigate_station/config/get":
          return overrides.config ?? MOCK_CONFIG;
        case "frigate_station/system/stats":
          return overrides.stats ?? MOCK_STATS;
        case "frigate_station/events/list":
          return { events: overrides.events ?? MOCK_EVENTS };
        case "frigate_station/ptz/command":
          return { ok: true };
        case "frigate_station/camera/toggle":
          return {
            camera: msg.camera,
            feature: msg.feature,
            upstream_feature: msg.feature,
            enabled: msg.enabled,
            ok: true,
          };
        default:
          return {};
      }
    }) as HomeAssistant["callWS"],
  };
}

async function flushUpdates(el: HTMLElement & { updateComplete: Promise<boolean> }) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
}

describe("Lovelace Cards, Visual Editors & Mobile Bottom-Sheet", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("registers all 3 cards in window.customCards and exposes getConfigElement + getStubConfig", () => {
    const types = (window.customCards ?? []).map((c) => c.type);
    expect(types).toContain("frigate-station-camera-card");
    expect(types).toContain("frigate-station-events-card");
    expect(types).toContain("frigate-station-status-card");

    expect(FrigateStationCameraCard.getStubConfig().camera).toBe("cam_front");
    expect(FrigateStationEventsCard.getStubConfig().limit).toBe(6);
    expect(FrigateStationStatusCard.getStubConfig().refresh_interval).toBe(30);

    expect(FrigateStationCameraCard.getConfigElement()).toBeInstanceOf(
      FrigateStationCameraCardEditor,
    );
    expect(FrigateStationEventsCard.getConfigElement()).toBeInstanceOf(
      FrigateStationEventsCardEditor,
    );
    expect(FrigateStationStatusCard.getConfigElement()).toBeInstanceOf(
      FrigateStationStatusCardEditor,
    );
  });

  it("emits config-changed events from all 3 visual editors", async () => {
    const hass = createMockHass();

    // 1. Camera Card Editor
    const camEditor = document.createElement(
      "frigate-station-camera-card-editor",
    ) as FrigateStationCameraCardEditor;
    camEditor.hass = hass;
    camEditor.setConfig(FrigateStationCameraCard.getStubConfig());
    document.body.appendChild(camEditor);
    await flushUpdates(camEditor);

    const camChanges: Array<Record<string, unknown>> = [];
    camEditor.addEventListener("config-changed", (e) => {
      camChanges.push((e as CustomEvent).detail.config);
    });

    const camSelect = camEditor.shadowRoot!.querySelector(
      'select[name="camera"]',
    ) as HTMLSelectElement;
    expect([...camSelect.options].map((o) => o.value)).toContain("cam_garden");
    camSelect.value = "cam_garden";
    camSelect.dispatchEvent(new Event("change"));
    expect(camChanges.at(-1)?.camera).toBe("cam_garden");

    const ptzCheckbox = camEditor.shadowRoot!.querySelector(
      'input[name="show_ptz"]',
    ) as HTMLInputElement;
    ptzCheckbox.checked = false;
    ptzCheckbox.dispatchEvent(new Event("change"));
    expect(camChanges.at(-1)?.show_ptz).toBe(false);

    // 2. Events Card Editor
    const evEditor = document.createElement(
      "frigate-station-events-card-editor",
    ) as FrigateStationEventsCardEditor;
    evEditor.hass = hass;
    evEditor.setConfig(FrigateStationEventsCard.getStubConfig());
    document.body.appendChild(evEditor);
    await flushUpdates(evEditor);

    const evChanges: Array<Record<string, unknown>> = [];
    evEditor.addEventListener("config-changed", (e) => {
      evChanges.push((e as CustomEvent).detail.config);
    });

    const labelSelect = evEditor.shadowRoot!.querySelector(
      'select[name="label"]',
    ) as HTMLSelectElement;
    labelSelect.value = "person";
    labelSelect.dispatchEvent(new Event("change"));
    expect(evChanges.at(-1)?.label).toBe("person");

    const clipCheckbox = evEditor.shadowRoot!.querySelector(
      'input[name="only_with_clip"]',
    ) as HTMLInputElement;
    clipCheckbox.checked = true;
    clipCheckbox.dispatchEvent(new Event("change"));
    expect(evChanges.at(-1)?.only_with_clip).toBe(true);

    // 3. Status Card Editor
    const stEditor = document.createElement(
      "frigate-station-status-card-editor",
    ) as FrigateStationStatusCardEditor;
    stEditor.hass = hass;
    stEditor.setConfig(FrigateStationStatusCard.getStubConfig());
    document.body.appendChild(stEditor);
    await flushUpdates(stEditor);

    const stChanges: Array<Record<string, unknown>> = [];
    stEditor.addEventListener("config-changed", (e) => {
      stChanges.push((e as CustomEvent).detail.config);
    });

    const tableCheckbox = stEditor.shadowRoot!.querySelector(
      'input[name="show_camera_table"]',
    ) as HTMLInputElement;
    tableCheckbox.checked = true;
    tableCheckbox.dispatchEvent(new Event("change"));
    expect(stChanges.at(-1)?.show_camera_table).toBe(true);

    const intervalInput = stEditor.shadowRoot!.querySelector(
      'input[name="refresh_interval"]',
    ) as HTMLInputElement;
    intervalInput.value = "60";
    intervalInput.dispatchEvent(new Event("change"));
    expect(stChanges.at(-1)?.refresh_interval).toBe(60);
  });

  it("renders Frigate-Host disk-policy alert, Coral TPU latency, offline cameras, and camera table in status card", async () => {
    const summary = deriveStatusSummary(MOCK_STATS, MOCK_CONFIG.cameras);
    expect(summary.exportsBlocked).toBe(true);
    expect(summary.offlineCameras.map((c) => c.name)).toEqual(["cam_garden"]);
    expect(summary.detectors[0]).toMatchObject({
      name: "coral",
      inferenceMs: 11.4,
      level: "ok",
    });

    const hass = createMockHass();
    const card = document.createElement(
      "frigate-station-status-card",
    ) as FrigateStationStatusCard;
    card.setConfig({
      ...FrigateStationStatusCard.getStubConfig(),
      show_camera_table: true,
      refresh_interval: 0,
    });
    card.hass = hass;
    document.body.appendChild(card);
    await flushUpdates(card);

    const root = card.shadowRoot!;
    const storageAlert = root.querySelector('[data-testid="storage-alert"]');
    expect(storageAlert?.textContent).toContain("Export-Schutz aktiv");
    expect(storageAlert?.textContent).toContain("93%");

    const offlineAlert = root.querySelector('[data-testid="offline-cameras-alert"]');
    expect(offlineAlert?.textContent).toContain("cam_garden");

    const detectorKpi = root.querySelector('[data-testid="detector-kpi"]');
    expect(detectorKpi?.textContent).toContain("11.4 ms");

    expect(root.querySelectorAll("tbody tr").length).toBe(2);
  });

  it("passes label and only_with_clip filters in frigate-station-events-card", async () => {
    const hass = createMockHass();
    const card = document.createElement(
      "frigate-station-events-card",
    ) as FrigateStationEventsCard;
    card.setConfig({
      type: "custom:frigate-station-events-card",
      camera: "cam_front",
      label: "person",
      only_with_clip: true,
      limit: 4,
    });
    card.hass = hass;
    document.body.appendChild(card);
    await flushUpdates(card);

    const listCall = hass.calls.find(
      (c) => c.type === "frigate_station/events/list",
    );
    expect(listCall).toMatchObject({
      cameras: ["cam_front"],
      labels: ["person"],
      has_clip: true,
      limit: 4,
    });
  });

  it("opens mobile bottom sheet in camera card, switches tabs (Events/Toggles/PTZ), and enforces >= 48px touch tokens", async () => {
    vi.stubGlobal("innerWidth", 390);
    vi.stubGlobal("innerHeight", 844);

    // Verify 48px touch-target rules in shared tokens & bottom-sheet styles
    expect(obsidianThemeStyles.cssText).toContain("--fs-touch-min: 48px");
    expect(obsidianThemeStyles.cssText).toContain("max-width: 600px");
    const sheetCss = FsBottomSheet.styles
      .map((s) => (typeof s === "string" ? s : s.cssText))
      .join("\n");
    expect(sheetCss).toContain("min-inline-size: 48px");
    expect(sheetCss).toContain("min-block-size: 48px");

    const hass = createMockHass();
    const card = document.createElement(
      "frigate-station-camera-card",
    ) as FrigateStationCameraCard;
    card.setConfig(FrigateStationCameraCard.getStubConfig());
    card.hass = hass;
    document.body.appendChild(card);
    await flushUpdates(card);

    const ptzTrigger = card.shadowRoot!.querySelector(
      '[data-testid="mobile-sheet-ptz"]',
    ) as HTMLButtonElement;
    expect(ptzTrigger).toBeTruthy();
    ptzTrigger.click();
    await flushUpdates(card);

    const sheet = card.shadowRoot!.querySelector("fs-bottom-sheet") as FsBottomSheet;
    expect(sheet.open).toBe(true);
    expect(sheet.activeTab).toBe("ptz");

    // Trigger PTZ move from bottom sheet
    const upBtn = sheet.shadowRoot!.querySelector(
      'button[aria-label="PTZ Hoch"]',
    ) as HTMLButtonElement;
    upBtn.click();
    await flushUpdates(sheet);
    expect(
      hass.calls.some(
        (c) =>
          c.type === "frigate_station/ptz/command" &&
          c.action === "move" &&
          c.direction === "up",
      ),
    ).toBe(true);

    // Switch to Quick-Toggles tab
    const tabs = [...sheet.shadowRoot!.querySelectorAll('[role="tab"]')] as HTMLButtonElement[];
    const togglesTab = tabs.find((t) => t.textContent?.includes("Quick-Toggles"))!;
    togglesTab.click();
    await flushUpdates(sheet);
    expect(sheet.activeTab).toBe("toggles");
    expect(sheet.shadowRoot!.querySelector("fs-quick-toggles")).toBeTruthy();

    // Switch to Events tab and select clip
    const eventsTab = tabs.find((t) => t.textContent?.includes("Events"))!;
    eventsTab.click();
    await flushUpdates(sheet);
    const playClipBtn = sheet.shadowRoot!.querySelector(
      'button[aria-label="Clip abspielen"]',
    ) as HTMLButtonElement;
    playClipBtn.click();
    await flushUpdates(card);
    expect(sheet.open).toBe(false);

    // Re-open and close via Escape
    ptzTrigger.click();
    await flushUpdates(card);
    expect(sheet.open).toBe(true);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await flushUpdates(card);
    expect(sheet.open).toBe(false);
  });
});
