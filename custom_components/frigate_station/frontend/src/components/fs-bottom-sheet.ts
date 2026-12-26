import { LitElement, css, html, nothing } from "lit";
import { isSafeMediaUrl } from "../api/ws-client.js";
import { obsidianThemeStyles } from "../styles/tokens.js";
import type {
  BottomSheetTab,
  CameraMetadata,
  CameraToggleFeature,
  FrigateEvent,
  PtzAction,
  PtzDirection,
} from "../types.js";
import { formatDateTime, formatScorePercent } from "../utils/format.js";
import "./fs-quick-toggles.js";

const SWIPE_CLOSE_THRESHOLD_PX = 64;

const TAB_LABELS: Record<BottomSheetTab, string> = {
  events: "Ereignisse",
  toggles: "Quick-Toggles",
  ptz: "PTZ-Steuerung",
};

/**
 * Mobile-portrait Bottom-Sheet for <frigate-station-camera-card>.
 * Provides Events, Quick-Toggles, and PTZ controls with >= 48x48 px touch targets,
 * swipe-down dismissal, backdrop close, and Escape handling.
 */
export class FsBottomSheet extends LitElement {
  static override properties = {
    open: { type: Boolean, reflect: true },
    activeTab: { type: String },
    camera: { type: Object },
    events: { type: Array },
    isAdmin: { type: Boolean },
    showPtz: { type: Boolean },
    showQuickToggles: { type: Boolean },
    onToggleFeature: { attribute: false },
    dragOffsetY: { type: Number, state: true },
  };

  declare open: boolean;
  declare activeTab: BottomSheetTab;
  declare camera: CameraMetadata | null;
  declare events: FrigateEvent[];
  declare isAdmin: boolean;
  declare showPtz: boolean;
  declare showQuickToggles: boolean;
  declare onToggleFeature:
    | ((feature: CameraToggleFeature, enabled: boolean) => Promise<void>)
    | undefined;
  declare private dragOffsetY: number;

  private pointerStartY: number | null = null;
  private readonly keydownHandler = (e: KeyboardEvent): void => {
    if (this.open && e.key === "Escape") {
      e.preventDefault();
      this.requestClose();
    }
  };

  constructor() {
    super();
    this.open = false;
    this.activeTab = "events";
    this.camera = null;
    this.events = [];
    this.isAdmin = false;
    this.showPtz = true;
    this.showQuickToggles = true;
    this.onToggleFeature = undefined;
    this.dragOffsetY = 0;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (typeof document !== "undefined") {
      document.addEventListener("keydown", this.keydownHandler);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (typeof document !== "undefined") {
      document.removeEventListener("keydown", this.keydownHandler);
    }
  }

  private requestClose(): void {
    this.dragOffsetY = 0;
    this.pointerStartY = null;
    this.dispatchEvent(
      new CustomEvent("fs-bottom-sheet-close", {
        bubbles: true,
        composed: true,
      }),
    );
  }

  private selectTab(tab: BottomSheetTab): void {
    this.activeTab = tab;
    this.dispatchEvent(
      new CustomEvent("fs-bottom-sheet-tab-change", {
        detail: { tab },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private emitPtz(
    action: PtzAction,
    direction?: PtzDirection,
    preset?: string,
  ): void {
    if (!this.camera) return;
    this.dispatchEvent(
      new CustomEvent("fs-ptz-command", {
        detail: {
          camera: this.camera.name,
          action,
          direction,
          preset,
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private handleHandlePointerDown(e: PointerEvent): void {
    this.pointerStartY = e.clientY;
    this.dragOffsetY = 0;
  }

  private handleHandlePointerMove(e: PointerEvent): void {
    if (this.pointerStartY === null) return;
    const delta = e.clientY - this.pointerStartY;
    this.dragOffsetY = delta > 0 ? delta : 0;
  }

  private handleHandlePointerUp(e: PointerEvent): void {
    if (this.pointerStartY === null) return;
    const delta = e.clientY - this.pointerStartY;
    this.pointerStartY = null;
    this.dragOffsetY = 0;
    if (delta >= SWIPE_CLOSE_THRESHOLD_PX) {
      this.requestClose();
    }
  }

  static override styles = [
    obsidianThemeStyles,
    css`
      :host {
        display: contents;
      }

      .backdrop {
        position: fixed;
        inset: 0;
        z-index: 1200;
        background: rgba(2, 6, 23, 0.78);
        display: flex;
        align-items: flex-end;
        justify-content: center;
      }

      .sheet {
        inline-size: 100%;
        max-inline-size: 640px;
        max-block-size: 82dvh;
        display: flex;
        flex-direction: column;
        border-start-start-radius: var(--fs-radius-lg);
        border-start-end-radius: var(--fs-radius-lg);
        border: 1px solid var(--fs-glass-border);
        border-block-end: none;
        background: var(--fs-bg-surface);
        color: var(--fs-text-primary);
        box-shadow: 0 -12px 32px rgba(0, 0, 0, 0.65);
        overflow: hidden;
      }

      .sheet-handle-zone {
        display: flex;
        align-items: center;
        justify-content: center;
        min-block-size: 36px;
        padding: 10px 0 4px;
        cursor: grab;
        touch-action: none;
      }

      .sheet-handle {
        inline-size: 44px;
        block-size: 5px;
        border-radius: 999px;
        background: rgba(203, 213, 225, 0.55);
      }

      .sheet-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 4px 14px 10px;
        border-block-end: 1px solid var(--fs-border-subtle);
      }

      .sheet-title {
        font-size: 0.96rem;
        font-weight: 700;
      }

      .tab-bar {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
        gap: 8px;
        padding: 10px 14px;
        border-block-end: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
      }

      .sheet-body {
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 12px 14px 18px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .fs-btn {
        min-inline-size: 48px;
        min-block-size: 48px;
      }

      .event-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px;
        border-radius: var(--fs-radius-sm);
        background: var(--fs-bg-elevated);
        border: 1px solid var(--fs-border-subtle);
      }

      .event-info {
        display: flex;
        align-items: center;
        gap: 10px;
        min-inline-size: 0;
        font-size: 0.84rem;
      }

      .event-thumb {
        inline-size: 64px;
        block-size: 40px;
        border-radius: 6px;
        object-fit: cover;
        flex-shrink: 0;
      }

      .ptz-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(48px, 72px));
        justify-content: center;
        gap: 8px;
      }

      .ptz-zoom-row,
      .ptz-presets {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
      }

      .empty-hint {
        color: var(--fs-text-muted);
        font-size: 0.88rem;
        margin: 0;
      }
    `,
  ];

  private renderEventsTab() {
    if (this.events.length === 0) {
      return html`<p class="empty-hint">Keine aktuellen Ereignisse vorhanden.</p>`;
    }
    return html`
      ${this.events.map((ev) => {
        const thumb = isSafeMediaUrl(ev.thumbnail_url);
        const score = formatScorePercent(ev.top_score || ev.score);
        return html`
          <div class="event-row">
            <div class="event-info">
              ${thumb
                ? html`<img class="event-thumb" src=${thumb} alt=${ev.label} />`
                : nothing}
              <div>
                <strong>${ev.sub_label ?? ev.label}</strong>
                ${score ? ` (${score})` : ""}
                <div>${formatDateTime(ev.start_time)}</div>
              </div>
            </div>
            <button
              type="button"
              class="fs-btn fs-btn--primary"
              aria-label="Clip abspielen"
              @click=${() => {
                this.dispatchEvent(
                  new CustomEvent("fs-select-event", {
                    detail: { event: ev },
                    bubbles: true,
                    composed: true,
                  }),
                );
              }}
            >
              ▶ Clip
            </button>
          </div>
        `;
      })}
    `;
  }

  private renderTogglesTab() {
    if (!this.camera) {
      return html`<p class="empty-hint">Keine Kamera ausgewählt.</p>`;
    }
    return html`
      <fs-quick-toggles
        .camera=${this.camera}
        .isAdmin=${this.isAdmin}
        .onToggle=${this.onToggleFeature}
      ></fs-quick-toggles>
    `;
  }

  private renderPtzTab() {
    const ptz = this.camera?.ptz;
    if (
      !this.camera ||
      !ptz ||
      (!ptz.pan_tilt && !ptz.zoom && (ptz.presets?.length ?? 0) === 0)
    ) {
      return html`<p class="empty-hint">PTZ wird von dieser Kamera nicht unterstützt.</p>`;
    }
    return html`
      <div class="ptz-grid" role="group" aria-label="PTZ Steuerkreuz">
        <span></span>
        <button
          type="button"
          class="fs-btn"
          aria-label="PTZ Hoch"
          @click=${() => this.emitPtz("move", "up")}
        >
          ▲
        </button>
        <span></span>
        <button
          type="button"
          class="fs-btn"
          aria-label="PTZ Links"
          @click=${() => this.emitPtz("move", "left")}
        >
          ◀
        </button>
        <button
          type="button"
          class="fs-btn fs-btn--danger"
          aria-label="PTZ Stop"
          @click=${() => this.emitPtz("stop")}
        >
          ■
        </button>
        <button
          type="button"
          class="fs-btn"
          aria-label="PTZ Rechts"
          @click=${() => this.emitPtz("move", "right")}
        >
          ▶
        </button>
        <span></span>
        <button
          type="button"
          class="fs-btn"
          aria-label="PTZ Runter"
          @click=${() => this.emitPtz("move", "down")}
        >
          ▼
        </button>
        <span></span>
      </div>

      ${ptz.zoom
        ? html`
            <div class="ptz-zoom-row">
              <button
                type="button"
                class="fs-btn"
                @click=${() => this.emitPtz("zoom", "in")}
              >
                Zoom +
              </button>
              <button
                type="button"
                class="fs-btn"
                @click=${() => this.emitPtz("zoom", "out")}
              >
                Zoom −
              </button>
            </div>
          `
        : nothing}

      ${(ptz.presets?.length ?? 0) > 0
        ? html`
            <div class="ptz-presets">
              ${ptz.presets.map(
                (preset) => html`
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => this.emitPtz("preset", undefined, preset)}
                  >
                    ${preset}
                  </button>
                `,
              )}
            </div>
          `
        : nothing}
    `;
  }

  override render() {
    if (!this.open) return nothing;
    const sheetStyle =
      this.dragOffsetY > 0
        ? `transform: translateY(${this.dragOffsetY}px);`
        : "";

    return html`
      <div
        class="backdrop"
        @click=${(e: MouseEvent) => {
          if (e.target === e.currentTarget) {
            this.requestClose();
          }
        }}
      >
        <div
          class="sheet"
          role="dialog"
          aria-modal="true"
          aria-label=${TAB_LABELS[this.activeTab]}
          style=${sheetStyle}
        >
          <div
            class="sheet-handle-zone"
            @pointerdown=${this.handleHandlePointerDown}
            @pointermove=${this.handleHandlePointerMove}
            @pointerup=${this.handleHandlePointerUp}
          >
            <div class="sheet-handle"></div>
          </div>

          <div class="sheet-header">
            <span class="sheet-title">
              ${this.camera?.name ?? "Kamera"} · ${TAB_LABELS[this.activeTab]}
            </span>
            <button
              type="button"
              class="fs-btn"
              aria-label="Bottom-Sheet schließen"
              @click=${() => this.requestClose()}
            >
              ✕
            </button>
          </div>

          <div class="tab-bar" role="tablist" aria-label="Kamera-Aktionen">
            <button
              type="button"
              role="tab"
              class="fs-btn"
              aria-selected=${this.activeTab === "events" ? "true" : "false"}
              @click=${() => this.selectTab("events")}
            >
              Events (${this.events.length})
            </button>

            ${this.showQuickToggles
              ? html`
                  <button
                    type="button"
                    role="tab"
                    class="fs-btn"
                    aria-selected=${this.activeTab === "toggles" ? "true" : "false"}
                    @click=${() => this.selectTab("toggles")}
                  >
                    Quick-Toggles
                  </button>
                `
              : nothing}

            ${this.showPtz
              ? html`
                  <button
                    type="button"
                    role="tab"
                    class="fs-btn"
                    aria-selected=${this.activeTab === "ptz" ? "true" : "false"}
                    @click=${() => this.selectTab("ptz")}
                  >
                    PTZ
                  </button>
                `
              : nothing}
          </div>

          <div class="sheet-body">
            ${this.activeTab === "events"
              ? this.renderEventsTab()
              : this.activeTab === "toggles"
                ? this.renderTogglesTab()
                : this.renderPtzTab()}
          </div>
        </div>
      </div>
    `;
  }
}

if (!customElements.get("fs-bottom-sheet")) {
  customElements.define("fs-bottom-sheet", FsBottomSheet);
}
