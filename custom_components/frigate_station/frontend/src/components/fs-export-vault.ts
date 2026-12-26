import { LitElement, css, html, nothing } from "lit";
import { FrigateStationClient, isSafeMediaUrl } from "../api/ws-client.js";
import { obsidianThemeStyles } from "../styles/tokens.js";
import type { DiskPolicyStatus, FrigateExport } from "../types.js";
import { formatDateTime } from "../utils/format.js";

const EXPORT_POLL_INTERVAL_MS = 5000;

function sanitizeDownloadFilename(name: string, fallbackId: string): string {
  const base = (name || fallbackId || "frigate-export")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
  const safeBase = base || "frigate-export";
  return safeBase.toLowerCase().endsWith(".mp4") ? safeBase : `${safeBase}.mp4`;
}

/**
 * Export-Tresor (`<fs-export-vault>`): lists Frigate clip exports, polls
 * in-progress jobs every 5 s, provides XSS-safe proxy MP4 downloads, shows the
 * active disk-protection policy (< 5% block, > 30d auto-cleanup), and restricts
 * deletion strictly to Home Assistant admins.
 */
export class FsExportVault extends LitElement {
  static override properties = {
    client: { type: Object },
    isAdmin: { type: Boolean },
    diskPolicy: { type: Object },
    retentionDays: { type: Number },
    refreshKey: { type: Number },
    exports: { type: Array, state: true },
    loading: { type: Boolean, state: true },
    error: { type: String, state: true },
    selectedIds: { type: Array, state: true },
    confirmDeleteIds: { type: Array, state: true },
    deleting: { type: Boolean, state: true },
    statusMessage: { type: String, state: true },
  };

  declare client: FrigateStationClient | null;
  declare isAdmin: boolean;
  declare diskPolicy: DiskPolicyStatus | null;
  declare retentionDays: number;
  declare refreshKey: number;
  declare exports: FrigateExport[];
  declare private loading: boolean;
  declare private error: string | null;
  declare private selectedIds: string[];
  declare private confirmDeleteIds: string[];
  declare private deleting: boolean;
  declare private statusMessage: string | null;

  private pollTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    super();
    this.client = null;
    this.isAdmin = false;
    this.diskPolicy = null;
    this.retentionDays = 30;
    this.refreshKey = 0;
    this.exports = [];
    this.loading = false;
    this.error = null;
    this.selectedIds = [];
    this.confirmDeleteIds = [];
    this.deleting = false;
    this.statusMessage = null;
  }

  static override styles = [
    obsidianThemeStyles,
    css`
      :host {
        display: block;
      }

      .vault-shell {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .vault-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .vault-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }

      .policy-banner {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-surface);
        font-size: 0.85rem;
      }

      .policy-banner--blocked {
        border-color: rgba(248, 113, 113, 0.55);
        background: rgba(248, 113, 113, 0.12);
        color: #fecaca;
      }

      .confirm-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid rgba(251, 191, 36, 0.55);
        background: rgba(251, 191, 36, 0.12);
        font-size: 0.85rem;
      }

      .export-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .export-card {
        display: grid;
        grid-template-columns: auto 1fr auto;
        align-items: center;
        gap: 12px;
        padding: 12px;
        border-radius: var(--fs-radius-md);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-surface);
      }

      .export-card--no-select {
        grid-template-columns: 1fr auto;
      }

      .export-info {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-inline-size: 0;
      }

      .export-title-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }

      .export-title {
        font-weight: 600;
        color: var(--fs-text-primary);
      }

      .export-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        font-size: 0.8rem;
        color: var(--fs-text-secondary);
      }

      .status-pill {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 0.74rem;
        font-weight: 600;
      }

      .status-pill--ready {
        background: rgba(52, 211, 153, 0.16);
        color: #6ee7b7;
      }

      .status-pill--pending {
        background: rgba(34, 211, 238, 0.16);
        color: #67e8f9;
      }

      .card-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }

      .empty-state {
        padding: 24px;
        text-align: center;
        border-radius: var(--fs-radius-md);
        border: 1px dashed var(--fs-border-subtle);
        color: var(--fs-text-secondary);
      }

      @media (max-width: 720px) {
        .export-card,
        .export-card--no-select {
          grid-template-columns: 1fr;
        }
      }
    `,
  ];

  override connectedCallback(): void {
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.stopPolling();
  }

  override updated(changed: Map<string, unknown>): void {
    if (changed.has("client") || changed.has("refreshKey")) {
      void this.loadExports();
    }
  }

  private stopPolling(): void {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private syncPolling(): void {
    const hasInProgress = this.exports.some((e) => e.in_progress);
    if (hasInProgress && this.client) {
      if (this.pollTimer === null) {
        this.pollTimer = setInterval(() => {
          void this.loadExports(true);
        }, EXPORT_POLL_INTERVAL_MS);
      }
    } else {
      this.stopPolling();
    }
  }

  public async loadExports(silent = false): Promise<void> {
    if (!this.client) return;
    if (!silent) {
      this.loading = true;
    }
    this.error = null;
    try {
      const items = await this.client.listExports();
      this.exports = Array.isArray(items) ? items : [];
      const validIds = new Set(this.exports.map((e) => e.id));
      this.selectedIds = this.selectedIds.filter((id) => validIds.has(id));
      this.syncPolling();
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : "Exporte konnten nicht geladen werden.";
      this.stopPolling();
    } finally {
      this.loading = false;
    }
  }

  private toggleSelect(id: string): void {
    if (!this.isAdmin) return;
    if (this.selectedIds.includes(id)) {
      this.selectedIds = this.selectedIds.filter((item) => item !== id);
    } else {
      this.selectedIds = [...this.selectedIds, id];
    }
  }

  private requestDelete(ids: string[]): void {
    if (!this.isAdmin || ids.length === 0) return;
    this.confirmDeleteIds = [...ids];
  }

  private async confirmDelete(): Promise<void> {
    if (!this.isAdmin || !this.client || this.confirmDeleteIds.length === 0) {
      return;
    }
    this.deleting = true;
    this.error = null;
    this.statusMessage = null;
    try {
      const deleted = await this.client.deleteExports(this.confirmDeleteIds);
      const deletedCount =
        deleted.count || deleted.deleted_ids.length || this.confirmDeleteIds.length;
      this.confirmDeleteIds = [];
      this.selectedIds = [];
      this.statusMessage = `${deletedCount} Export(e) gelöscht.`;
      await this.loadExports();
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : "Löschen fehlgeschlagen.";
    } finally {
      this.deleting = false;
    }
  }

  private formatRemainingRetention(dateSec: number): string {
    if (!Number.isFinite(dateSec) || dateSec <= 0) {
      return "Aufbewahrung unbekannt";
    }
    const effectiveRetention = Math.max(
      1,
      this.diskPolicy?.export_retention_days ?? this.retentionDays ?? 30,
    );
    const expiresAt = dateSec + effectiveRetention * 86400;
    const remainingSec = expiresAt - Math.floor(Date.now() / 1000);
    if (remainingSec <= 0) {
      return "Bereinigung fällig";
    }
    const remainingDays = Math.ceil(remainingSec / 86400);
    return `Restlaufzeit: ${remainingDays} Tag(e)`;
  }

  override render() {
    const policy = this.diskPolicy;
    const minFree = policy?.min_free_disk_percent ?? 5;
    const retention = policy?.export_retention_days ?? this.retentionDays ?? 30;
    const freeObs = policy?.min_free_percent_observed;
    const blocked = Boolean(policy?.exports_blocked);

    return html`
      <section class="vault-shell" aria-label="Export-Tresor">
        <div class="vault-header">
          <div>
            <strong>Export-Tresor</strong>
            <span class="export-meta">
              MP4-Proxy-Download &amp; automatische Bereinigung nach ${retention} Tagen
            </span>
          </div>
          <div class="vault-actions">
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              ?disabled=${this.loading}
              @click=${() => void this.loadExports()}
            >
              ${this.loading ? "Lade…" : "Aktualisieren"}
            </button>
            ${this.isAdmin && this.selectedIds.length > 0
              ? html`
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact fs-btn--danger"
                    ?disabled=${this.deleting}
                    @click=${() => this.requestDelete(this.selectedIds)}
                  >
                    Ausgewählte löschen (${this.selectedIds.length})
                  </button>
                `
              : nothing}
          </div>
        </div>

        <div
          class="policy-banner ${blocked ? "policy-banner--blocked" : ""}"
          role="status"
        >
          <span>
            <strong>Disk-Schutz-Policy:</strong>
            Blockade bei &lt; ${minFree.toFixed(1)} % freiem Speicher
            ${freeObs !== null && freeObs !== undefined
              ? ` (aktuell min. ${freeObs.toFixed(1)} % frei${policy?.critical_mount ? ` auf ${policy.critical_mount}` : ""})`
              : " (Speicher-Metrik nicht verfügbar — Fail-Closed)"}
          </span>
          <span>
            ${blocked
              ? "Exporte blockiert"
              : `Auto-Cleanup: > ${retention} Tage`}
          </span>
        </div>

        ${this.error
          ? html`<div class="policy-banner policy-banner--blocked" role="alert">
              ${this.error}
            </div>`
          : nothing}
        ${this.statusMessage
          ? html`<div class="policy-banner" role="status">${this.statusMessage}</div>`
          : nothing}

        ${this.isAdmin && this.confirmDeleteIds.length > 0
          ? html`
              <div class="confirm-bar" role="alertdialog" aria-label="Löschen bestätigen">
                <span>
                  ${this.confirmDeleteIds.length} Export(e) unwiderruflich löschen?
                </span>
                <div class="vault-actions">
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact fs-btn--danger"
                    ?disabled=${this.deleting}
                    @click=${() => void this.confirmDelete()}
                  >
                    ${this.deleting ? "Lösche…" : "Endgültig löschen"}
                  </button>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    ?disabled=${this.deleting}
                    @click=${() => {
                      this.confirmDeleteIds = [];
                    }}
                  >
                    Abbrechen
                  </button>
                </div>
              </div>
            `
          : nothing}

        ${this.exports.length === 0
          ? html`
              <div class="empty-state">
                ${this.loading
                  ? "Lade Exporte…"
                  : "Keine Exporte im Tresor vorhanden."}
              </div>
            `
          : html`
              <div class="export-list">
                ${this.exports.map((exp) => {
                  const safeDownloadUrl = isSafeMediaUrl(exp.download_url);
                  const safeFilename = sanitizeDownloadFilename(exp.name, exp.id);
                  const canDownload = !exp.in_progress && Boolean(safeDownloadUrl);
                  return html`
                    <article
                      class="export-card ${this.isAdmin ? "" : "export-card--no-select"}"
                    >
                      ${this.isAdmin
                        ? html`
                            <input
                              type="checkbox"
                              aria-label=${`Export ${exp.name || exp.id} auswählen`}
                              .checked=${this.selectedIds.includes(exp.id)}
                              @change=${() => this.toggleSelect(exp.id)}
                            />
                          `
                        : nothing}
                      <div class="export-info">
                        <div class="export-title-row">
                          <span class="export-title">${exp.name || exp.id}</span>
                          <span
                            class="status-pill ${exp.in_progress
                              ? "status-pill--pending"
                              : "status-pill--ready"}"
                          >
                            ${exp.in_progress ? "Wird erstellt…" : "Fertig"}
                          </span>
                        </div>
                        <div class="export-meta">
                          <span>Kamera: ${exp.camera}</span>
                          <span>Erstellt: ${formatDateTime(exp.date)}</span>
                          <span>${this.formatRemainingRetention(exp.date)}</span>
                        </div>
                      </div>
                      <div class="card-actions">
                        ${canDownload
                          ? html`
                              <a
                                class="fs-btn fs-btn--compact fs-btn--primary"
                                href=${safeDownloadUrl!}
                                download=${safeFilename}
                              >
                                MP4 herunterladen
                              </a>
                            `
                          : html`
                              <button
                                type="button"
                                class="fs-btn fs-btn--compact"
                                disabled
                                aria-disabled="true"
                              >
                                ${exp.in_progress
                                  ? "Wird erstellt…"
                                  : "Download nicht verfügbar"}
                              </button>
                            `}
                        ${this.isAdmin
                          ? html`
                              <button
                                type="button"
                                class="fs-btn fs-btn--compact fs-btn--danger"
                                ?disabled=${this.deleting}
                                @click=${() => this.requestDelete([exp.id])}
                              >
                                Löschen
                              </button>
                            `
                          : nothing}
                      </div>
                    </article>
                  `;
                })}
              </div>
            `}
      </section>
    `;
  }
}

if (!customElements.get("fs-export-vault")) {
  customElements.define("fs-export-vault", FsExportVault);
}
