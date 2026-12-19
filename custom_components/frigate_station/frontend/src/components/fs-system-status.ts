import { LitElement, css, html, nothing } from "lit";
import { obsidianThemeStyles } from "../styles/tokens.js";
import type { CameraMetadata, FrigateStats } from "../types.js";
import { computeStorageStatus, formatUptime } from "../utils/format.js";

/**
 * System & AI Status view showing LXC storage alerts, offline cameras,
 * detector latencies, and camera pipeline FPS diagnostics.
 */
export class FsSystemStatus extends LitElement {
  static override properties = {
    stats: { type: Object },
    cameras: { type: Array },
    version: { type: String },
    operationMode: { type: String },
  };

  declare stats: FrigateStats | null;
  declare cameras: CameraMetadata[];
  declare version: string;
  declare operationMode: string;

  constructor() {
    super();
    this.stats = null;
    this.cameras = [];
    this.version = "unknown";
    this.operationMode = "ui_bridge";
  }

  static override styles = [
    obsidianThemeStyles,
    css`
      :host {
        display: block;
        min-inline-size: 0;
        max-inline-size: 100%;
        overflow-x: hidden;
      }

      .status-shell {
        display: flex;
        flex-direction: column;
        gap: 10px;
        min-inline-size: 0;
        max-inline-size: 100%;
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(155px, 100%), 1fr));
        gap: 8px;
        min-inline-size: 0;
      }

      .kpi-card {
        padding: 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-inline-size: 0;
      }

      .kpi-label {
        font-size: 0.74rem;
        color: var(--fs-text-muted);
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .kpi-value {
        font-size: 1.15rem;
        font-weight: 700;
        color: var(--fs-text-primary);
        overflow-wrap: anywhere;
      }

      .table-wrap {
        overflow-x: auto;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        max-inline-size: 100%;
      }

      table {
        inline-size: 100%;
        border-collapse: collapse;
        font-size: 0.85rem;
      }

      th,
      td {
        padding: 8px 10px;
        text-align: start;
        border-block-end: 1px solid var(--fs-border-hairline);
      }

      th {
        color: var(--fs-text-muted);
        font-size: 0.74rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        background: var(--fs-bg-elevated);
      }

      .camera-cards {
        display: none;
      }

      .camera-card {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        min-inline-size: 0;
      }

      .camera-card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .camera-card-meta {
        font-size: 0.8rem;
        color: var(--fs-text-secondary);
        overflow-wrap: anywhere;
      }

      @media (max-width: 720px) {
        .table-wrap {
          display: none;
        }

        .camera-cards {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
      }
    `,
  ];

  override render() {
    const storage = computeStorageStatus(this.stats?.storage);
    const diskPolicy = this.stats?.disk_policy;
    const minFreePct = diskPolicy?.min_free_disk_percent ?? 5;
    const retentionDays = diskPolicy?.export_retention_days ?? 30;
    const freePct = Math.round((100 - storage.maxUsedPercent) * 10) / 10;
    const exportsBlocked =
      diskPolicy?.exports_blocked ??
      (storage.totalGiB > 0 && freePct < minFreePct);
    const offlineCameras = this.cameras.filter(
      (c) => !c.enabled || c.camera_fps <= 0,
    );
    const detectors = Object.entries(this.stats?.detectors ?? {});

    return html`
      <div class="status-shell">
        ${storage.level !== "ok" || exportsBlocked
          ? html`
              <div
                class="fs-banner ${storage.level === "warning" && !exportsBlocked ? "fs-banner--warning" : ""}"
                role="alert"
              >
                <span>
                  ⚠ Massenspeicher Warnung (${storage.criticalMount ?? "LXC"}):
                  ${storage.maxUsedPercent}% belegt
                  (${storage.usedGiB} / ${storage.totalGiB} GiB)
                  ${exportsBlocked
                    ? ` — Export-Schutz aktiv (< ${minFreePct}% frei)`
                    : ""}
                </span>
                <span>Aufbewahrung / Exporte prüfen (max. ${retentionDays}d)</span>
              </div>
            `
          : nothing}

        ${offlineCameras.length > 0
          ? html`
              <div class="fs-banner fs-banner--warning" role="status">
                <span>
                  ⚠ ${offlineCameras.length} Kamera(s) offline / ohne Signal:
                  ${offlineCameras.map((c) => c.name).join(", ")}
                </span>
              </div>
            `
          : nothing}

        <div class="kpi-grid">
          <div class="kpi-card">
            <span class="kpi-label">Frigate Server</span>
            <span class="kpi-value">${this.version}</span>
            <span>Modus: ${this.operationMode}</span>
          </div>

          <div class="kpi-card">
            <span class="kpi-label">Laufzeit</span>
            <span class="kpi-value">${formatUptime(this.stats?.service_uptime)}</span>
            <span>${this.cameras.length} Kameras konfiguriert</span>
          </div>

          <div class="kpi-card">
            <span class="kpi-label">Speicher</span>
            <span class="kpi-value">${storage.maxUsedPercent}%</span>
            <span>
              ${storage.usedGiB} / ${storage.totalGiB} GiB · Min. ${minFreePct}% frei ·
              Max. ${retentionDays}d Exporte
            </span>
          </div>

          ${detectors.map(
            ([name, det]) => html`
              <div class="kpi-card">
                <span class="kpi-label">Detektor · ${name}</span>
                <span class="kpi-value">
                  ${typeof det.inference_speed === "number"
                    ? `${det.inference_speed.toFixed(1)} ms`
                    : "--"}
                </span>
                <span>PID: ${det.pid ?? "--"}</span>
              </div>
            `,
          )}
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kamera</th>
                <th>Status</th>
                <th>Kamera FPS</th>
                <th>Detect FPS</th>
                <th>Zonen</th>
                <th>Funktionen</th>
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
                    <td>${cam.camera_fps.toFixed(1)} fps</td>
                    <td>${cam.detection_fps.toFixed(1)} fps</td>
                    <td>${cam.zones.join(", ") || "—"}</td>
                    <td>
                      ${[
                        cam.detect_enabled ? "Detect" : null,
                        cam.record_enabled ? "Record" : null,
                        cam.audio_enabled ? "Audio" : null,
                        cam.ptz.pan_tilt ? "PTZ" : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </td>
                  </tr>
                `;
              })}
            </tbody>
          </table>
        </div>

        <div class="camera-cards" aria-label="Kamera-Statusliste">
          ${this.cameras.map((cam) => {
            const online = cam.enabled && cam.camera_fps > 0;
            const features =
              [
                cam.detect_enabled ? "Detect" : null,
                cam.record_enabled ? "Record" : null,
                cam.audio_enabled ? "Audio" : null,
                cam.ptz.pan_tilt ? "PTZ" : null,
              ]
                .filter(Boolean)
                .join(" · ") || "—";
            return html`
              <article class="camera-card">
                <div class="camera-card-head">
                  <strong>${cam.name}</strong>
                  <span
                    class="fs-pill ${online ? "fs-pill--live" : "fs-pill--offline"}"
                  >
                    <span class="fs-dot"></span>
                    ${online ? "Online" : "Offline"}
                  </span>
                </div>
                <div class="camera-card-meta">
                  Kamera: ${cam.camera_fps.toFixed(1)} fps · Detect: ${cam.detection_fps.toFixed(1)} fps
                </div>
                <div class="camera-card-meta">
                  Zonen: ${cam.zones.join(", ") || "—"} · ${features}
                </div>
              </article>
            `;
          })}
        </div>
      </div>
    `;
  }
}

if (!customElements.get("fs-system-status")) {
  customElements.define("fs-system-status", FsSystemStatus);
}
