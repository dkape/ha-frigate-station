import { beforeEach, describe, expect, it, vi } from "vitest";
import "../src/index.js";
import type { FsCameraTile } from "../src/components/fs-camera-tile.js";
import type { FsQuickToggles } from "../src/components/fs-quick-toggles.js";
import type { CameraMetadata, HomeAssistant } from "../src/types.js";

const SAMPLE_CAMERA: CameraMetadata = {
  name: "cam_front",
  enabled: true,
  detect_enabled: true,
  record_enabled: true,
  snapshots_enabled: false,
  audio_enabled: true,
  zones: ["strasse", "einfahrt"],
  zone_definitions: [
    {
      name: "strasse",
      points: [
        [0, 0],
        [0.4, 0],
        [0.4, 0.25],
      ],
      color: [255, 127, 14],
      objects: ["car"],
    },
    {
      name: "einfahrt",
      points: [
        [0.1, 0.2],
        [0.8, 0.2],
        [0.8, 0.9],
      ],
      color: [31, 119, 180],
      objects: ["person", "car"],
    },
  ],
  objects_track: ["person", "car"],
  ptz: {
    pan_tilt: true,
    zoom: false,
    autotracking: false,
    presets: ["aussichtspunkt 1"],
  },
  camera_fps: 24,
  detection_fps: 5,
  snapshot_url: "/api/frigate_station/media/snapshot/cam_front/latest.jpg?uid=u1&exp=9999999999&sig=ok",
};

async function flush(el: { updateComplete: Promise<boolean> }): Promise<void> {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
}

describe("<fs-quick-toggles> & <fs-camera-tile> PoC integration", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("renders Detect, Record, Snapshots with optimistic pending state and success event", async () => {
    const el = document.createElement("fs-quick-toggles") as FsQuickToggles;
    el.camera = SAMPLE_CAMERA;
    el.isAdmin = true;

    let resolveToggle!: () => void;
    const onToggle = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveToggle = resolve;
        }),
    );
    el.onToggle = onToggle;

    const events: CustomEvent[] = [];
    el.addEventListener("fs-camera-toggle", (ev) => events.push(ev as CustomEvent));
    document.body.appendChild(el);
    await flush(el);

    const detectBtn = el.shadowRoot?.querySelector(
      'button[data-feature="detect"]',
    ) as HTMLButtonElement;
    const recordBtn = el.shadowRoot?.querySelector(
      'button[data-feature="record"]',
    ) as HTMLButtonElement;
    const snapBtn = el.shadowRoot?.querySelector(
      'button[data-feature="snapshots"]',
    ) as HTMLButtonElement;

    expect(detectBtn.getAttribute("aria-pressed")).toBe("true");
    expect(recordBtn.getAttribute("aria-pressed")).toBe("true");
    expect(snapBtn.getAttribute("aria-pressed")).toBe("false");

    detectBtn.click();
    await flush(el);

    // Optimistic state flipped to false while pending
    expect(detectBtn.getAttribute("aria-pressed")).toBe("false");
    expect(detectBtn.textContent).toContain("…");
    expect(onToggle).toHaveBeenCalledWith("detect", false);

    resolveToggle();
    await flush(el);

    expect(events).toHaveLength(1);
    expect(events[0].detail).toEqual({
      camera: "cam_front",
      feature: "detect",
      enabled: false,
    });
  });

  it("rolls back optimistic toggle on error and announces via aria-live assertive", async () => {
    const el = document.createElement("fs-quick-toggles") as FsQuickToggles;
    el.camera = SAMPLE_CAMERA;
    el.isAdmin = true;
    el.onToggle = vi.fn(async () => {
      throw new Error("Frigate nicht erreichbar");
    });

    document.body.appendChild(el);
    await flush(el);

    const snapBtn = el.shadowRoot?.querySelector(
      'button[data-feature="snapshots"]',
    ) as HTMLButtonElement;
    expect(snapBtn.getAttribute("aria-pressed")).toBe("false");

    snapBtn.click();
    await flush(el);

    expect(snapBtn.getAttribute("aria-pressed")).toBe("false");
    const alert = el.shadowRoot?.querySelector('[role="alert"]');
    expect(alert?.getAttribute("aria-live")).toBe("assertive");
    expect(alert?.textContent).toContain("Frigate nicht erreichbar");
  });

  it("enforces non-admin RBAC with aria-disabled and supports keyboard roving tabindex", async () => {
    const el = document.createElement("fs-quick-toggles") as FsQuickToggles;
    el.camera = SAMPLE_CAMERA;
    el.isAdmin = false;
    const onToggle = vi.fn(async () => undefined);
    el.onToggle = onToggle;

    document.body.appendChild(el);
    await flush(el);

    const buttons = Array.from(
      el.shadowRoot?.querySelectorAll("button") ?? [],
    ) as HTMLButtonElement[];
    expect(buttons).toHaveLength(5);
    for (const btn of buttons) {
      expect(btn.getAttribute("aria-disabled")).toBe("true");
    }

    buttons[0].click();
    await flush(el);
    expect(onToggle).not.toHaveBeenCalled();

    const toolbar = el.shadowRoot?.querySelector('[role="toolbar"]') as HTMLElement;
    buttons[0].focus();
    toolbar.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(buttons[1].getAttribute("tabindex")).toBe("0");
  });

  it("integrates quick toggles, SVG zone overlay scaffold, and 2-way audio slot inside <fs-camera-tile>", async () => {
    const callWS = vi.fn(async (msg: Record<string, unknown>) => {
      if (msg.type === "frigate_station/stream/urls") {
        return {
          stream: "cam_front_sub",
          webrtc_http_url: "/api/frigate_station/webrtc/cam_front_sub",
          webrtc_ws_url: "/api/frigate_station/webrtc/cam_front_sub/ws?uid=u1&exp=9999999999&sig=ok",
          mse_ws_url: "/api/frigate_station/mse/cam_front_sub/ws?uid=u1&exp=9999999999&sig=ok",
          snapshot_url: "/api/frigate_station/media/snapshot/cam_front/latest.jpg?uid=u1&exp=9999999999&sig=ok",
          expires_at: 9999999999,
          capabilities: {
            video: true,
            audio: true,
            audio_codec: "PCMA/8000",
            two_way_audio: false,
            mse_audio_supported: false,
          },
        };
      }
      if (msg.type === "frigate_station/camera/toggle") {
        return {
          camera: msg.camera,
          feature: msg.feature,
          upstream_feature: "recordings",
          enabled: msg.enabled,
          ok: true,
        };
      }
      return {};
    });

    const hass: HomeAssistant = {
      user: { id: "alice", name: "Alice", is_admin: true },
      callWS: callWS as HomeAssistant["callWS"],
    };

    const tile = document.createElement("fs-camera-tile") as FsCameraTile;
    tile.hass = hass;
    tile.camera = SAMPLE_CAMERA;
    tile.go2rtcStreams = ["cam_front", "cam_front_sub"];
    document.body.appendChild(tile);
    await flush(tile);

    // Top HUD status pill present with role="status"
    const statusPill = tile.shadowRoot?.querySelector('.hud-top [role="status"]');
    expect(statusPill).not.toBeNull();

    // Quick-Toggles wired to frigate_station/camera/toggle
    const togglesEl = tile.shadowRoot?.querySelector("fs-quick-toggles") as FsQuickToggles;
    expect(togglesEl).not.toBeNull();
    const recordBtn = togglesEl.shadowRoot?.querySelector(
      'button[data-feature="record"]',
    ) as HTMLButtonElement;
    recordBtn.click();
    await flush(tile);
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/camera/toggle",
      camera: "cam_front",
      feature: "record",
      enabled: false,
    });

    // Zone button toggles <fs-zone-overlay> SVG polygons
    const zonesBtn = Array.from(
      tile.shadowRoot?.querySelectorAll("button") ?? [],
    ).find((b) => b.textContent?.includes("Zonen"));
    zonesBtn?.click();
    await flush(tile);
    const zoneOverlay = tile.shadowRoot?.querySelector("fs-zone-overlay");
    const polygons = zoneOverlay?.shadowRoot?.querySelectorAll("polygon");
    expect(polygons?.length).toBe(2);

    // 2-way audio PTT structural slot & Mute toggle
    const pttBtn = tile.shadowRoot?.querySelector(
      'button[aria-label*="Sprechfunk (Push-to-Talk)"]',
    );
    expect(pttBtn?.getAttribute("aria-disabled")).toBe("true");
    const muteBtn = tile.shadowRoot?.querySelector(
      'button[aria-label="Ton einschalten"]',
    ) as HTMLButtonElement | null;
    expect(muteBtn).not.toBeNull();
    muteBtn?.click();
    await flush(tile);
    expect(
      tile.shadowRoot?.querySelector('button[aria-label="Ton stummschalten"]'),
    ).not.toBeNull();

    tile.remove();
  });
});
