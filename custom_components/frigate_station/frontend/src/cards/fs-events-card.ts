import { LitElement, css, html, nothing } from "lit";
import { FrigateStationClient, isSafeMediaUrl } from "../api/ws-client.js";
import { obsidianThemeStyles } from "../styles/tokens.js";
import type {
  FrigateEvent,
  FrigateEventsCardConfig,
  HomeAssistant,
} from "../types.js";
import { formatDateTime, formatScorePercent } from "../utils/format.js";

/**
 * Compact Lovelace Events Card with 1-click inline <dialog> clip playback
 * and zero Media Browser navigation.
 */
export class FrigateStationEventsCard extends LitElement {
  static override properties = {
    hass: { type: Object },
    config: { type: Object, state: true },
    events: { type: Array, state: true },
    activeClipEvent: { type: Object, state: true },
    loading: { type: Boolean, state: true },
    errorMessage: { type: String, state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare private config: FrigateEventsCardConfig;
  declare private events: FrigateEvent[];
  declare private activeClipEvent: FrigateEvent | null;
  declare private loading: boolean;
  declare private errorMessage: string | null;

  private loaded = false;
  private inFlight = false;

  constructor() {
    super();
    this.config = {};
    this.events = [];
    this.activeClipEvent = null;
    this.loading = false;
    this.errorMessage = null;
  }

  static getStubConfig(): FrigateEventsCardConfig {
    return {
      type: "custom:frigate-station-events-card",
      title: "Letzte Frigate-Ereignisse",
      limit: 6,
      only_with_clip: false,
    };
  }

  static getConfigElement(): HTMLElement {
    return document.createElement("frigate-station-events-card-editor");
  }

  setConfig(config: FrigateEventsCardConfig): void {
    this.config = { ...config };
    this.loaded = false;
    if (this.hass) {
      void this.loadEvents();
    }
  }

  getCardSize(): number {
    return 4;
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
        gap: 10px;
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
      }

      .event-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        background: var(--fs-bg-elevated);
        border: 1px solid var(--fs-border-subtle);
      }

      .event-main {
        display: flex;
        align-items: center;
        gap: 10px;
        min-inline-size: 0;
        font-size: 0.84rem;
      }

      .thumb {
        inline-size: 64px;
        block-size: 40px;
        border-radius: 6px;
        object-fit: cover;
        flex-shrink: 0;
      }

      .row-actions {
        display: flex;
        gap: 6px;
        flex-shrink: 0;
      }

      dialog.clip-dialog {
        max-inline-size: min(820px, 92dvw);
        inline-size: 100%;
        padding: 16px;
        border-radius: var(--fs-radius-lg);
        border: 1px solid var(--fs-glass-border);
        background: var(--fs-bg-surface);
        color: var(--fs-text-primary);
      }

      dialog.clip-dialog::backdrop {
        background: rgba(2, 6, 23, 0.82);
      }

      .dialog-video {
        display: block;
        inline-size: 100%;
        aspect-ratio: 16 / 9;
        border-radius: var(--fs-radius-sm);
        background: #000;
        margin-block-start: 10px;
      }

      @media (max-width: 600px), (max-width: 820px) and (orientation: portrait) {
        .event-row {
          flex-direction: column;
          align-items: stretch;
        }

        .row-actions {
          justify-content: flex-end;
        }

        .fs-btn {
          min-inline-size: 48px;
          min-block-size: 48px;
        }

        dialog.clip-dialog {
          max-inline-size: 100dvw;
          margin-block-end: 0;
          border-end-start-radius: 0;
          border-end-end-radius: 0;
        }
      }
    `,
  ];

  override updated(changed: Map<string, unknown>): void {
    if (
      (changed.has("hass") || changed.has("config")) &&
      this.hass &&
      !this.loaded &&
      !this.inFlight
    ) {
      void this.loadEvents();
    }
  }

  private async loadEvents(): Promise<void> {
    if (!this.hass || this.inFlight) return;
    this.inFlight = true;
    this.loading = true;
    const client = new FrigateStationClient(this.hass);
    try {
      this.events = await client.listEvents({
        cameras: this.config.camera ? [this.config.camera] : undefined,
        labels: this.config.label ? [this.config.label] : undefined,
        has_clip: this.config.only_with_clip ? true : undefined,
        limit: this.config.limit ?? 6,
      });
      this.loaded = true;
      this.errorMessage = null;
    } catch (err) {
      this.loaded = false;
      this.errorMessage =
        err instanceof Error ? err.message : "Ereignisse konnten nicht geladen werden.";
    } finally {
      this.inFlight = false;
      this.loading = false;
    }
  }

  private async openClip(ev: FrigateEvent): Promise<void> {
    this.activeClipEvent = ev;
    await this.updateComplete;
    const dialog = this.renderRoot.querySelector("dialog.clip-dialog") as
      | HTMLDialogElement
      | null;
    if (!dialog) return;
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }

  private closeClip(): void {
    const dialog = this.renderRoot.querySelector("dialog.clip-dialog") as
      | HTMLDialogElement
      | null;
    if (dialog) {
      if (typeof dialog.close === "function" && dialog.open) {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
    this.activeClipEvent = null;
  }

  override render() {
    const title = this.config.title ?? "Letzte Ereignisse";
    const clipUrl = isSafeMediaUrl(this.activeClipEvent?.clip_url);
    const snapUrl =
      isSafeMediaUrl(this.activeClipEvent?.snapshot_url) ??
      isSafeMediaUrl(this.activeClipEvent?.thumbnail_url);

    return html`
      <div class="card-wrap">
        <div class="card-header">
          <span>${title}</span>
          <a class="fs-btn fs-btn--compact" href="/frigate-station">
            Monitor ↗
          </a>
        </div>

        ${this.errorMessage
          ? html`
              <div class="fs-banner" role="alert">
                <span>${this.errorMessage}</span>
                <button
                  type="button"
                  class="fs-btn fs-btn--compact"
                  data-testid="card-retry"
                  @click=${() => void this.loadEvents()}
                >
                  Erneut versuchen
                </button>
              </div>
            `
          : nothing}

        ${this.loading && this.events.length === 0 && !this.errorMessage
          ? html`<div role="status" data-testid="card-loading">Ereignisse werden geladen…</div>`
          : nothing}

        ${this.events.map((ev) => {
          const thumb = isSafeMediaUrl(ev.thumbnail_url);
          const score = formatScorePercent(ev.top_score || ev.score);
          return html`
            <div class="event-row">
              <div class="event-main">
                ${thumb
                  ? html`<img class="thumb" src=${thumb} alt=${ev.label} />`
                  : nothing}
                <div>
                  <strong>${ev.camera}</strong> · ${ev.sub_label ?? ev.label}
                  ${score ? ` (${score})` : ""}
                  <div>${formatDateTime(ev.start_time)}</div>
                </div>
              </div>
              <div class="row-actions">
                <button
                  type="button"
                  class="fs-btn fs-btn--compact fs-btn--primary"
                  @click=${() => void this.openClip(ev)}
                >
                  ▶
                </button>
              </div>
            </div>
          `;
        })}

        <dialog
          class="clip-dialog"
          aria-label="Clip Wiedergabe"
          @click=${(e: MouseEvent) => {
            if (e.target === e.currentTarget) this.closeClip();
          }}
        >
          ${this.activeClipEvent
            ? html`
                <div class="card-header">
                  <span>
                    ${this.activeClipEvent.camera} ·
                    ${this.activeClipEvent.sub_label ?? this.activeClipEvent.label}
                  </span>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => this.closeClip()}
                  >
                    ✕
                  </button>
                </div>
                ${clipUrl
                  ? html`<video class="dialog-video" controls autoplay playsinline src=${clipUrl}></video>`
                  : snapUrl
                    ? html`<img class="dialog-video" src=${snapUrl} alt=${this.activeClipEvent.camera} />`
                    : nothing}
              `
            : nothing}
        </dialog>
      </div>
    `;
  }
}

if (!customElements.get("frigate-station-events-card")) {
  customElements.define("frigate-station-events-card", FrigateStationEventsCard);
}
