import { afterEach, describe, expect, it, vi } from "vitest";
import "../src/index.js";
import type { FsTimelineBar } from "../src/components/fs-timeline-bar.js";
import type { FsExportVault } from "../src/components/fs-export-vault.js";
import type { FrigateStationPanel } from "../src/components/fs-monitor-panel.js";
import type { FrigateExport, HomeAssistant } from "../src/types.js";

function createMockClient(overrides: Record<string, unknown> = {}) {
  return {
    listExports: vi.fn().mockResolvedValue([]),
    createExport: vi.fn().mockResolvedValue({
      success: true,
      export_id: "exp-new-1",
      message: "started",
      disk_policy: {
        min_free_disk_percent: 5.0,
        export_retention_days: 30,
        min_free_percent_observed: 42.0,
        critical_mount: "/media/frigate/exports",
        exports_blocked: false,
      },
    }),
    deleteExports: vi.fn().mockResolvedValue({ deleted_ids: ["exp-1"], count: 1 }),
    ...overrides,
  };
}

describe("Export-Tresor & Disk-Schutz-Policy (TA 3/4)", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.useRealTimers();
  });

  it("enforces max 3600s export range on <fs-timeline-bar> and emits fs-export-range-request", async () => {
    const timeline = document.createElement("fs-timeline-bar") as FsTimelineBar;
    const now = 1_700_000_000;
    timeline.cameras = ["front_door"];
    timeline.cameraName = "front_door";
    timeline.windowStart = now - 7200;
    timeline.windowEnd = now;
    timeline.currentTimestamp = now - 5000;
    document.body.appendChild(timeline);
    await timeline.updateComplete;

    // Set In-Point at now - 5000 and Out-Point at now (5000s span -> clamped to 3600s)
    timeline.setExportInPoint(now - 5000);
    timeline.setExportOutPoint(now);
    await timeline.updateComplete;

    expect(timeline.exportSelectionActive).toBe(true);
    expect(timeline.exportEndTs! - timeline.exportStartTs!).toBeLessThanOrEqual(3600);
    expect(timeline.exportEndTs! - timeline.exportStartTs!).toBe(3600);

    const requested: Array<{ camera: string; startTs: number; endTs: number }> = [];
    timeline.addEventListener("fs-export-range-request", (e) => {
      requested.push((e as CustomEvent).detail);
    });

    const exportBtn = Array.from(
      timeline.shadowRoot!.querySelectorAll("button"),
    ).find((b) => b.textContent?.includes("Clip exportieren")) as HTMLButtonElement;
    expect(exportBtn).toBeDefined();
    expect(exportBtn.disabled).toBe(false);
    exportBtn.click();

    expect(requested).toHaveLength(1);
    expect(requested[0]).toEqual({
      camera: "front_door",
      startTs: now - 3600,
      endTs: now,
    });

    // When disk policy blocks exports (< 5% free), button is disabled
    timeline.exportsBlocked = true;
    await timeline.updateComplete;
    expect(exportBtn.disabled).toBe(true);
  });

  it("validates proxy MP4 downloads, polls in-progress exports, and restricts delete to admins", async () => {
    vi.useFakeTimers();
    const now = Math.floor(Date.now() / 1000);
    const inProgressList: FrigateExport[] = [
      {
        id: "exp-1",
        camera: "front_door",
        name: "Paketlieferung",
        date: now - 3600,
        in_progress: true,
        export_case: null,
        download_url: "/api/frigate_station/export/exp-1?token=abc",
      },
      {
        id: "exp-unsafe",
        camera: "front_door",
        name: "Unsafe",
        date: now - 7200,
        in_progress: false,
        export_case: null,
        download_url: "https://evil.example.com/clip.mp4",
      },
    ];
    const completedList: FrigateExport[] = [
      { ...inProgressList[0], in_progress: false },
      inProgressList[1],
    ];

    const client = createMockClient({
      listExports: vi
        .fn()
        .mockResolvedValueOnce(inProgressList)
        .mockResolvedValueOnce(completedList),
    });

    // Non-admin user: no delete buttons or checkboxes
    const vault = document.createElement("fs-export-vault") as FsExportVault;
    vault.client = client as never;
    vault.isAdmin = false;
    vault.diskPolicy = {
      min_free_disk_percent: 5.0,
      export_retention_days: 30,
      min_free_percent_observed: 3.2,
      critical_mount: "/media/frigate/exports",
      exports_blocked: true,
    };
    document.body.appendChild(vault);
    await vi.waitFor(() => expect(vault.exports).toHaveLength(2));
    await vault.updateComplete;

    expect(vault.shadowRoot!.textContent).toContain("Exporte blockiert");
    expect(vault.shadowRoot!.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
    expect(
      Array.from(vault.shadowRoot!.querySelectorAll("button")).some((b) =>
        b.textContent?.includes("Löschen"),
      ),
    ).toBe(false);

    // Unsafe external https:// URL must NOT produce an <a> download link
    const anchorsBefore = vault.shadowRoot!.querySelectorAll("a[download]");
    expect(anchorsBefore).toHaveLength(0);

    // Advance 5s -> polling updates in_progress=false -> safe proxy <a> appears
    await vi.advanceTimersByTimeAsync(5000);
    await vault.updateComplete;
    const anchorsAfter = vault.shadowRoot!.querySelectorAll("a[download]");
    expect(anchorsAfter).toHaveLength(1);
    expect(anchorsAfter[0].getAttribute("href")).toBe(
      "/api/frigate_station/export/exp-1?token=abc",
    );

    // Admin user: delete button + confirmation dialog
    vault.isAdmin = true;
    await vault.updateComplete;
    const delBtn = Array.from(vault.shadowRoot!.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Löschen",
    ) as HTMLButtonElement;
    expect(delBtn).toBeDefined();
    delBtn.click();
    await vault.updateComplete;

    const confirmBtn = Array.from(
      vault.shadowRoot!.querySelectorAll("button"),
    ).find((b) => b.textContent?.includes("Endgültig löschen")) as HTMLButtonElement;
    expect(confirmBtn).toBeDefined();
    confirmBtn.click();
    await vi.waitFor(() =>
      expect(client.deleteExports).toHaveBeenCalledWith(["exp-1"]),
    );
  });

  it("blocks export dialog submission when free disk < 5% and allows when healthy", async () => {
    const panel = document.createElement("frigate-station-panel") as FrigateStationPanel;
    let blocked = true;
    const makeStats = () => ({
      detectors: {},
      storage: {
        "/media/frigate/exports": blocked
          ? { total: 1000, used: 960, free: 40 }
          : { total: 1000, used: 500, free: 500 },
      },
      disk_policy: {
        min_free_disk_percent: 5.0,
        export_retention_days: 30,
        min_free_percent_observed: blocked ? 4.0 : 50.0,
        critical_mount: "/media/frigate/exports",
        exports_blocked: blocked,
      },
      service: { uptime: 100, version: "0.18.0" },
    });
    const callWS = vi.fn().mockImplementation(async (msg: { type: string }) => {
      if (msg.type === "frigate_station/stats") {
        return makeStats();
      }
      if (msg.type === "frigate_station/config") {
        return {
          version: "0.18.0",
          operation_mode: "full",
          cameras: [{ name: "front_door", enabled: true, camera_fps: 15, zones: [] }],
          labels: [],
          zones: [],
          go2rtc_streams: [],
        };
      }
      if (msg.type === "frigate_station/events/list") return { events: [] };
      if (msg.type === "frigate_station/reviews/list") return { reviews: [] };
      if (msg.type === "frigate_station/exports/create") {
        return {
          export_id: "exp-new-1",
          status: "started",
          message: "ok",
          disk_policy: makeStats().disk_policy,
        };
      }
      if (msg.type === "frigate_station/exports/list") {
        return { exports: [] };
      }
      return {};
    });
    const hass: HomeAssistant = {
      user: { id: "u1", name: "Alice", is_admin: true },
      connection: {
        subscribeMessage: vi.fn().mockResolvedValue(() => {}),
      },
      callWS,
    };
    panel.hass = hass;
    document.body.appendChild(panel);
    await vi.waitFor(() =>
      expect(panel.shadowRoot!.querySelector("fs-timeline-bar")).not.toBeNull(),
    );
    await panel.updateComplete;

    // Trigger export range request from <fs-timeline-bar>
    const timeline = panel.shadowRoot!.querySelector("fs-timeline-bar");
    expect(timeline).not.toBeNull();
    timeline!.dispatchEvent(
      new CustomEvent("fs-export-range-request", {
        detail: { camera: "front_door", startTs: 1000, endTs: 1060 },
        bubbles: true,
        composed: true,
      }),
    );
    await panel.updateComplete;

    const dialog = panel.shadowRoot!.querySelector("dialog.export-modal");
    expect(dialog).not.toBeNull();
    const submitBtn = dialog!.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);
    expect(dialog!.textContent).toContain("Export blockiert durch Disk-Schutz-Policy");

    // Make disk healthy and submit
    blocked = false;
    (panel as unknown as { stats: unknown }).stats = makeStats();
    panel.requestUpdate();
    await panel.updateComplete;
    expect(submitBtn.disabled).toBe(false);
    submitBtn.click();

    await vi.waitFor(() =>
      expect(callWS).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "frigate_station/exports/create",
          camera: "front_door",
          start_time: 1000,
          end_time: 1060,
          source: "recordings",
          chapters: "recording_segments",
        }),
      ),
    );
  });
});
