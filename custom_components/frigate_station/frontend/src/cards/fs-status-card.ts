import { LitElement, css, html, nothing } from "lit";
import { FrigateStationClient } from "../api/ws-client.js";
import { obsidianThemeStyles } from "../styles/tokens.js";
import type {
  CameraMetadata,
  FrigateStats,
  FrigateStatusCardConfig,
  HomeAssistant,
} from "../types.js";
import { computeStorageStatus, formatUptime, type StorageSummary } from "../utils/format.js";

export interface DetectorStatusSummary {
  name: string;
  inferenceMs: number | null;
  pid: number | null;
  level: "ok" | "warning" | "critical";
}

export interface StatusCardSummary {
  storage: StorageSummary;
  minFreePct: number;
  retentionDays: number;
  freePct: number;
  exportsBlocked: boolean;
  offlineCameras: CameraMetadata[];
  onlineCount: number;
  totalCameras: number;
  detectors: DetectorStatusSummary[];
}

/**
 * Pure helper deriving Frigate host storage, disk-policy, detector latency, and
 * offline camera summaries for unit-testable rendering.
 */
export function deriveStatusSummary(
  stats: FrigateStats | null,
  cameras: CameraMetadata[],
): StatusCardSummary {
  const storage = computeStorageStatus(stats?.storage);
  const diskPolicy = stats?.disk_policy;
  const minFreePct = diskPolicy?.min_free_disk_percent ?? 5;
  const retentionDays = diskPolicy?.export_retention_days ?? 30;
  const freePct = Math.round((100 - storage.maxUsedPercent) * 10) / 10;
  const exportsBlocked =
    diskPolicy?.exports_blocked ?? (storage.totalGiB > 0 && freePct < minFreePct);

  const offlineCameras = cameras.filter((c) => !c.enabled || c.camera_fps <= 0);
  const onlineCount = Math.max(0, cameras.length - offlineCameras.length);

  const detectors: DetectorStatusSummary[] = Object.entries(
    stats?.detectors ?? {},
  ).map(([name, det]) => {
    const inferenceMs =
      typeof det?.inference_speed === "number" && Number.isFinite(det.inference_speed)
        ? det.inference_speed
        : null;
    const level: "ok" | "warning" | "critical" =
      inferenceMs === null
        ? "ok"
        : inferenceMs >= 50
          ? "critical"
          : inferenceMs >= 25
            ? "warning"
            : "ok";
    return {
      name,
      inferenceMs,
      pid: typeof det?.pid === "number" ? det.pid : null,
      level,
    };
  });

  return {
    storage,
    minFreePct,
    retentionDays,
    freePct,
    exportsBlocked,
    offlineCameras,
    onlineCount,
    totalCameras: cameras.length,
    detectors,
  };
}

/**
 * Lovelace Status Card for Frigate storage & disk-policy, Coral TPU latency,
 * and offline camera monitoring.
 */
export class FrigateStationStatusCard extends LitElement {
  static override properties = {
    hass: { type: Object },
    config: { type: Object, state: true },
    stats: { type: Object, state: true },
    cameras: { type: Array, state: true },
    version: { type: String, state: true },
    operationMode: { type: String, state: true },
    loading: { type: Boolean, state: true },
    errorMessage: { type: String, state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare private config: FrigateStatusCardConfig;
  declare private stats: FrigateStats | null;
  declare private cameras: CameraMetadata[];
  declare private version: string;
  declare private operationMode: string;
  declare private loading: boolean;
  declare private errorMessage: string | null;

  private loaded = false;
  private inFlight = false;
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  private readonly visibilityHandler = (): void => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      this.stopPolling();
    } else {
      this.startPolling();
      if (this.hass) {
        void this.loadStatus();
      }
    }
  };

  constructor() {
    super();
    this.config = {};
    this.stats = null;
    this.cameras = [];
    this.version = "unknown";
    this.operationMode = "ui_bridge";
    this.loading = false;
    this.errorMessage = null;
  }

  static getStubConfig(): FrigateStatusCardConfig {
    return {
      type: "custom:frigate-station-status-card",
      title: "Frigate Station Status",
      show_detectors: true,
      show_offline_cameras: true,
      show_camera_table: false,
      refresh_interval: 30,
    };
  }

  static getConfigElement(): HTMLElement {
    return document.createElement("frigate-station-status-card-editor");
  }

  setConfig(config: FrigateStatusCardConfig): void {
    const rawInterval = config?.refresh_interval;
    const refreshInterval =
      typeof rawInterval === "number" && Number.isFinite(rawInterval)
        ? rawInterval <= 0
          ? 0
          : Math.min(300, Math.max(10, Math.round(rawInterval)))
        : 30;
    this.config = {
      ...config,
      refresh_interval: refreshInterval,
    };
    this.loaded = false;
    this.stopPolling();
    if (this.isConnected) {
      this.startPolling();
    }
    if (this.hass) {
      void this.loadStatus();
    }
  }

  getCardSize(): number {
    return this.config.show_camera_table ? 6 : 4;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.visibilityHandler);
    }
    this.startPolling();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.stopPolling();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.visibilityHandler);
    }
  }

  override updated(changed: Map<string, unknown>): void {
    if (
      (changed.has("hass") || changed.has("config")) &&
      this.hass &&
      !this.loaded &&
      !this.inFlight
    ) {
      void this.loadStatus();
    }
  }

  private startPolling(): void {
    this.stopPolling();
    const intervalSec = this.config.refresh_interval ?? 30;
    if (intervalSec <= 0) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      return;
    }
    this.refreshTimer = setInterval(() => {
      if (this.hass) {
        void this.loadStatus();
      }
    }, intervalSec * 1000);
  }

  private stopPolling(): void {
    if (this.refreshTimer !== null) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  private async loadStatus(): Promise<void> {
    if (!this.hass || this.inFlight) return;
    this.inFlight = true;
    this.loading = true;
    const client = new FrigateStationClient(this.hass);
    try {
      const [cfg, stats] = await Promise.all([
        client.getConfig(),
        client.getSystemStats(),
      ]);
      this.cameras = cfg.cameras ?? [];
      this.version = cfg.version ?? stats.version ?? "unknown";
      this.operationMode = cfg.operation_mode ?? "ui_bridge";
      this.stats = stats;
      this.loaded = true;
      this.errorMessage = null;
    } catch (err) {
      this.loaded = false;
      this.errorMessage =
        err instanceof Error ? err.message : "Systemstatus konnte nicht geladen werden.";
    } finally {
      this.inFlight = false;
      this.loading = false;
    }
  }

  static override styles = [
    obsidianThemeStyles,
    css`
      :host {
        display: block;
      }

      .card-wrap {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px;
        border-radius: var(--fs-radius-md);
        background: var(--ha-card-background, var(--fs-bg-surface));
        border: 1px solid var(--fs-border-subtle);
      }

      .card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-weight: 700;
        font-size: 0.96rem;
      }

      .header-actions {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 10px;
      }

      .kpi-card {
        padding: 12px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .kpi-card--warning {
        border-color: #fbbf24;
      }

      .kpi-card--critical {
        border-color: #f87171;
      }

      .kpi-label {
        font-size: 0.74rem;
        color: var(--fs-text-muted);
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .kpi-value {
        font-size: 1.2rem;
        font-weight: 700;
        color: var(--fs-text-primary);
      }

      .kpi-sub {
        font-size: 0.78rem;
        color: var(--fs-text-secondary);
      }

      .table-wrap {
        overflow-x: auto;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
      }

      table {
        inline-size: 100%;
        border-collapse: collapse;
        font-size: 0.82rem;
      }

      th,
      td {
        padding: 8px 10px;
        text-align: start;
        border-block-end: 1px solid var(--fs-border-subtle);
      }

      th {
        color: var(--fs-text-muted);
        font-size: 0.72rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      @media (max-width: 600px), (max-width: 820px) and (orientation: portrait) {
        .kpi-grid {
          grid-template-columns: 1fr;
        }

        .card-header {
          flex-wrap: wrap;
        }

        .fs-btn {
          min-inline-size: 48px;
          min-block-size: 48px;
        }
      }
    `,
  ];

  override render() {
    const title = this.config.title ?? "Frigate Station Status";
    const showDetectors = this.config.show_detectors !== false;
    const showOffline = this.config.show_offline_cameras !== false;
    const showCameraTable = this.config.show_camera_table === true;
    const summary = deriveStatusSummary(this.stats, this.cameras);

    return html`
      <div class="card-wrap">
        <div class="card-header">
          <span>${title}</span>
          <div class="header-actions">
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              aria-label="Status aktualisieren"
              @click=${() => void this.loadStatus()}
            >
              ↻
            </button>
            <a class="fs-btn fs-btn--compact" href="/frigate-station">
              Monitor ↗
            </a>
          </div>
        </div>

        ${this.errorMessage
          ? html`
              <div class="fs-banner" role="alert">
                <span>${this.errorMessage}</span>
                <button
                  type="button"
                  class="fs-btn fs-btn--compact"
                  data-testid="card-retry"
                  @click=${() => void this.loadStatus()}
                >
                  Erneut versuchen
                </button>
              </div>
            `
          : nothing}

        ${this.loading && !this.stats && !this.errorMessage
          ? html`<div role="status" data-testid="card-loading">Systemstatus wird geladen…</div>`
          : nothing}

        ${summary.storage.level !== "ok" || summary.exportsBlocked
          ? html`
              <div
                class="fs-banner ${summary.storage.level === "warning" && !summary.exportsBlocked ? "fs-banner--warning" : ""}"
                role="alert"
                data-testid="storage-alert"
              >
                <span>
                  ⚠ Massenspeicher (${summary.storage.criticalMount ?? "Frigate"}):
                  ${summary.storage.maxUsedPercent}% belegt
                  (${summary.storage.usedGiB} / ${summary.storage.totalGiB} GiB)
                  ${summary.exportsBlocked
                    ? ` — Export-Schutz aktiv (< ${summary.minFreePct}% frei)`
                    : ""}
                </span>
                <span>Retention: max. ${summary.retentionDays}d</span>
              </div>
            `
          : nothing}

        ${showOffline && summary.offlineCameras.length > 0
          ? html`
              <div
                class="fs-banner fs-banner--warning"
                role="status"
                data-testid="offline-cameras-alert"
              >
                <span>
                  ⚠ ${summary.offlineCameras.length} Kamera(s) offline:
                  ${summary.offlineCameras.map((c) => c.name).join(", ")}
                </span>
              </div>
            `
          : nothing}

        <div class="kpi-grid">
          <div
            class="kpi-card ${summary.exportsBlocked || summary.storage.level === "critical"
              ? "kpi-card--critical"
              : summary.storage.level === "warning"
                ? "kpi-card--warning"
                : ""}"
          >
            <span class="kpi-label">Frigate Speicher</span>
            <span class="kpi-value">${summary.storage.maxUsedPercent}%</span>
            <span class="kpi-sub">
              ${summary.storage.usedGiB} / ${summary.storage.totalGiB} GiB · Min.
              ${summary.minFreePct}% frei · ${summary.retentionDays}d
            </span>
          </div>

          <div
            class="kpi-card ${summary.offlineCameras.length > 0 ? "kpi-card--warning" : ""}"
          >
            <span class="kpi-label">Kameras Online</span>
            <span class="kpi-value">
              ${summary.onlineCount} / ${summary.totalCameras}
            </span>
            <span class="kpi-sub">
              Laufzeit: ${formatUptime(this.stats?.service_uptime)} · ${this.version}
            </span>
          </div>

          ${showDetectors
            ? summary.detectors.map(
                (det) => html`
                  <div
                    class="kpi-card ${det.level === "critical"
                      ? "kpi-card--critical"
                      : det.level === "warning"
                        ? "kpi-card--warning"
                        : ""}"
                    data-testid="detector-kpi"
                  >
                    <span class="kpi-label">Detektor · ${det.name}</span>
                    <span class="kpi-value">
                      ${det.inferenceMs !== null
                        ? `${det.inferenceMs.toFixed(1)} ms`
                        : "--"}
                    </span>
                    <span class="kpi-sub">
                      PID: ${det.pid ?? "--"} · Modus: ${this.operationMode}
                    </span>
                  </div>
                `,
              )
            : nothing}
        </div>

        ${showCameraTable && this.cameras.length > 0
          ? html`
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Kamera</th>
                      <th>Status</th>
                      <th>FPS</th>
                      <th>Detect</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${this.cameras.map((cam) => {
                      const online = cam.enabled && cam.camera_fps > 0;
                      return html`
                        <tr>
                          <td><strong>${cam.name}</strong></td>
                          <td>
                            <span
                              class="fs-pill ${online ? "fs-pill--live" : "fs-pill--offline"}"
                            >
                              <span class="fs-dot"></span>
                              ${online ? "Online" : "Offline"}
                            </span>
                          </td>
                          <td>${cam.camera_fps.toFixed(1)}</td>
                          <td>${cam.detection_fps.toFixed(1)}</td>
                        </tr>
                      `;
                    })}
                  </tbody>
                </table>
              </div>
            `
          : nothing}
      </div>
    `;
  }
}

if (!customElements.get("frigate-station-status-card")) {
  customElements.define("frigate-station-status-card", FrigateStationStatusCard);
}
