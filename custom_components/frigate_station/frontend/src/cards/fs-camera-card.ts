import { LitElement, css, html, nothing } from "lit";
import { FrigateStationClient, isSafeMediaUrl } from "../api/ws-client.js";
import { obsidianThemeStyles } from "../styles/tokens.js";
import type {
  BottomSheetTab,
  CameraMetadata,
  CameraToggleFeature,
  FrigateCameraCardConfig,
  FrigateEvent,
  HomeAssistant,
  PtzAction,
  PtzDirection,
} from "../types.js";
import { applyCameraFeatureToggle } from "../components/fs-quick-toggles.js";
import { formatDateTime, formatScorePercent } from "../utils/format.js";
import "../components/fs-camera-tile.js";
import "../components/fs-bottom-sheet.js";

/**
 * Lovelace Camera Card with high-contrast persistent controls and an inline
 * "Aufnahmen & Ereignisse" drawer (zero HA Media Browser navigation required).
 */
export class FrigateStationCameraCard extends LitElement {
  static override properties = {
    hass: { type: Object },
    config: { type: Object, state: true },
    camera: { type: Object, state: true },
    go2rtcStreams: { type: Array, state: true },
    events: { type: Array, state: true },
    playbackEvent: { type: Object, state: true },
    recordingsDrawerOpen: { type: Boolean, state: true },
    bottomSheetOpen: { type: Boolean, state: true },
    bottomSheetTab: { type: String, state: true },
    loading: { type: Boolean, state: true },
    errorMessage: { type: String, state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare private config: FrigateCameraCardConfig;
  declare private camera: CameraMetadata | null;
  declare private go2rtcStreams: string[];
  declare private events: FrigateEvent[];
  declare private playbackEvent: FrigateEvent | null;
  declare private recordingsDrawerOpen: boolean;
  declare private bottomSheetOpen: boolean;
  declare private bottomSheetTab: BottomSheetTab;
  declare private loading: boolean;
  declare private errorMessage: string | null;

  private loadedForCamera: string | null = null;
  private inFlightCamera: string | null = null;
  private lastSheetTrigger: HTMLElement | null = null;

  constructor() {
    super();
    this.config = {};
    this.camera = null;
    this.go2rtcStreams = [];
    this.events = [];
    this.playbackEvent = null;
    this.recordingsDrawerOpen = false;
    this.bottomSheetOpen = false;
    this.bottomSheetTab = "events";
    this.loading = false;
    this.errorMessage = null;
  }

  static getStubConfig(): FrigateCameraCardConfig {
    return {
      type: "custom:frigate-station-camera-card",
      camera: "cam_front",
      show_ptz: true,
      show_zones: true,
      show_quick_toggles: true,
      compact_mobile: true,
    };
  }

  static getConfigElement(): HTMLElement {
    return document.createElement("frigate-station-camera-card-editor");
  }

  setConfig(config: FrigateCameraCardConfig): void {
    if (!config || !config.camera) {
      throw new Error("Bitte eine Kamera ('camera') konfigurieren.");
    }
    this.config = { ...config };
    this.loadedForCamera = null;
    if (this.hass) {
      void this.loadCardData();
    }
  }

  getCardSize(): number {
    return this.recordingsDrawerOpen ? 7 : 5;
  }

  static override styles = [
    obsidianThemeStyles,
    css`
      :host {
        display: block;
      }

      ha-card,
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
        font-size: 0.96rem;
      }

      .inline-drawer {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px;
        border-radius: var(--fs-radius-sm);
        background: var(--fs-bg-elevated);
        border: 1px solid var(--fs-border-subtle);
      }

      .drawer-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 0.84rem;
        font-weight: 700;
      }

      .recording-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px;
        border-radius: var(--fs-radius-sm);
        background: var(--fs-bg-surface);
        border: 1px solid var(--fs-border-subtle);
      }

      .recording-info {
        display: flex;
        align-items: center;
        gap: 8px;
        min-inline-size: 0;
        font-size: 0.82rem;
      }

      .recording-thumb {
        inline-size: 64px;
        block-size: 40px;
        border-radius: 6px;
        object-fit: cover;
        flex-shrink: 0;
      }

      .mobile-action-bar {
        display: none;
      }

      @media (max-width: 600px), (max-width: 820px) and (orientation: portrait) {
        .mobile-action-bar {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(92px, 1fr));
          gap: 8px;
        }

        .mobile-action-bar .fs-btn,
        .card-header .fs-btn {
          min-inline-size: 48px;
          min-block-size: 48px;
        }

        .inline-drawer {
          display: none;
        }
      }
    `,
  ];

  override updated(changed: Map<string, unknown>): void {
    if (
      (changed.has("hass") || changed.has("config")) &&
      this.hass &&
      this.config.camera &&
      this.loadedForCamera !== this.config.camera &&
      this.inFlightCamera !== this.config.camera
    ) {
      void this.loadCardData();
    }
  }

  private async loadCardData(): Promise<void> {
    if (!this.hass || !this.config.camera) return;
    const camName = this.config.camera;
    if (this.inFlightCamera === camName) return;
    this.inFlightCamera = camName;
    this.loading = true;
    const client = new FrigateStationClient(this.hass);
    try {
      const [cfg, evs] = await Promise.all([
        client.getConfig(),
        client.listEvents({ cameras: [camName], limit: this.config.limit ?? 8 }),
      ]);
      this.camera = cfg.cameras.find((c) => c.name === camName) ?? null;
      this.go2rtcStreams = cfg.go2rtc_streams ?? [];
      this.events = evs;
      this.loadedForCamera = camName;
      this.errorMessage = this.camera ? null : `Kamera '${camName}' nicht gefunden.`;
    } catch (err) {
      this.loadedForCamera = null;
      this.errorMessage =
        err instanceof Error ? err.message : "Kamera konnte nicht geladen werden.";
    } finally {
      if (this.inFlightCamera === camName) {
        this.inFlightCamera = null;
        this.loading = false;
      }
    }
  }

  private async handlePtz(
    e: CustomEvent<{
      camera: string;
      action: PtzAction;
      direction?: PtzDirection;
      preset?: string;
    }>,
  ): Promise<void> {
    if (!this.hass) return;
    const client = new FrigateStationClient(this.hass);
    await client.sendPtzCommand({
      camera: e.detail.camera,
      action: e.detail.action,
      direction: e.detail.direction,
      preset: e.detail.preset,
    });
  }

  private openBottomSheet(tab: BottomSheetTab, trigger?: HTMLElement | null): void {
    this.lastSheetTrigger = trigger ?? null;
    this.bottomSheetTab = tab;
    this.bottomSheetOpen = true;
  }

  private closeBottomSheet(): void {
    this.bottomSheetOpen = false;
    const trigger = this.lastSheetTrigger;
    this.lastSheetTrigger = null;
    if (trigger && typeof trigger.focus === "function") {
      queueMicrotask(() => trigger.focus());
    }
  }

  private isMobilePortraitViewport(): boolean {
    if (typeof window === "undefined") return false;
    return (
      window.innerWidth <= 600 ||
      (window.innerWidth <= 820 && window.innerHeight > window.innerWidth)
    );
  }

  private readonly handleSheetToggleFeature = async (
    feature: CameraToggleFeature,
    enabled: boolean,
  ): Promise<void> => {
    if (!this.hass || !this.camera) return;
    const client = new FrigateStationClient(this.hass);
    await client.toggleCameraFeature(this.camera.name, feature, enabled);
    this.camera = applyCameraFeatureToggle(this.camera, feature, enabled);
  };

  override render() {
    const title = this.config.title ?? `Frigate Station: ${this.config.camera ?? ""}`;
    const showPtz = this.config.show_ptz !== false;
    const showQuickToggles = this.config.show_quick_toggles !== false;
    const compactMobile = this.config.compact_mobile !== false;
    const isAdmin = Boolean(this.hass?.user?.is_admin);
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
                  @click=${() => void this.loadCardData()}
                >
                  Erneut versuchen
                </button>
              </div>
            `
          : nothing}

        ${this.loading && !this.camera && !this.errorMessage
          ? html`<div role="status" data-testid="card-loading">Kamera wird geladen…</div>`
          : nothing}

        ${this.camera
          ? html`
              <fs-camera-tile
                .hass=${this.hass}
                .camera=${this.camera}
                .go2rtcStreams=${this.go2rtcStreams}
                .playbackEvent=${this.playbackEvent}
                @fs-ptz-command=${this.handlePtz}
                @fs-camera-toggle=${(
                  e: CustomEvent<{
                    camera: string;
                    feature: CameraToggleFeature;
                    enabled: boolean;
                  }>,
                ) => {
                  if (this.camera && this.camera.name === e.detail.camera) {
                    this.camera = applyCameraFeatureToggle(
                      this.camera,
                      e.detail.feature,
                      e.detail.enabled,
                    );
                  }
                }}
                @fs-return-live=${() => {
                  this.playbackEvent = null;
                }}
                @fs-open-recordings=${() => {
                  if (compactMobile && this.isMobilePortraitViewport()) {
                    this.openBottomSheet("events");
                  } else {
                    this.recordingsDrawerOpen = !this.recordingsDrawerOpen;
                  }
                }}
              ></fs-camera-tile>

              ${compactMobile
                ? html`
                    <div
                      class="mobile-action-bar"
                      role="toolbar"
                      aria-label="Mobile Kamera-Aktionen"
                    >
                      <button
                        type="button"
                        class="fs-btn"
                        data-testid="mobile-sheet-events"
                        @click=${(e: Event) =>
                          this.openBottomSheet(
                            "events",
                            e.currentTarget as HTMLElement,
                          )}
                      >
                        Events (${this.events.length})
                      </button>
                      ${showQuickToggles
                        ? html`
                            <button
                              type="button"
                              class="fs-btn"
                              data-testid="mobile-sheet-toggles"
                              @click=${(e: Event) =>
                                this.openBottomSheet(
                                  "toggles",
                                  e.currentTarget as HTMLElement,
                                )}
                            >
                              Toggles
                            </button>
                          `
                        : nothing}
                      ${showPtz
                        ? html`
                            <button
                              type="button"
                              class="fs-btn"
                              data-testid="mobile-sheet-ptz"
                              @click=${(e: Event) =>
                                this.openBottomSheet(
                                  "ptz",
                                  e.currentTarget as HTMLElement,
                                )}
                            >
                              PTZ
                            </button>
                          `
                        : nothing}
                    </div>
                  `
                : nothing}
            `
          : nothing}

        ${this.recordingsDrawerOpen
          ? html`
              <section class="inline-drawer" aria-label="Inline Aufnahmen und Ereignisse">
                <div class="drawer-head">
                  <span>Direkt-Aufnahmen (${this.events.length})</span>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => {
                      this.recordingsDrawerOpen = false;
                    }}
                  >
                    ✕
                  </button>
                </div>

                ${this.events.length === 0
                  ? html`<span>Keine aktuellen Aufnahmen vorhanden.</span>`
                  : this.events.map((ev) => {
                      const thumb = isSafeMediaUrl(ev.thumbnail_url);
                      const score = formatScorePercent(ev.top_score || ev.score);
                      return html`
                        <div class="recording-row">
                          <div class="recording-info">
                            ${thumb
                              ? html`
                                  <img
                                    class="recording-thumb"
                                    src=${thumb}
                                    alt=${ev.label}
                                  />
                                `
                              : nothing}
                            <div>
                              <strong>${ev.sub_label ?? ev.label}</strong>
                              ${score ? ` (${score})` : ""}
                              <div>${formatDateTime(ev.start_time)}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            class="fs-btn fs-btn--compact fs-btn--primary"
                            @click=${() => {
                              this.playbackEvent = ev;
                            }}
                          >
                            ▶ Clip
                          </button>
                        </div>
                      `;
                    })}
              </section>
            `
          : nothing}

        <fs-bottom-sheet
          .open=${this.bottomSheetOpen}
          .activeTab=${this.bottomSheetTab}
          .camera=${this.camera}
          .events=${this.events}
          .isAdmin=${isAdmin}
          .showPtz=${showPtz}
          .showQuickToggles=${showQuickToggles}
          .onToggleFeature=${this.handleSheetToggleFeature}
          @fs-bottom-sheet-close=${() => this.closeBottomSheet()}
          @fs-bottom-sheet-tab-change=${(
            e: CustomEvent<{ tab: BottomSheetTab }>,
          ) => {
            this.bottomSheetTab = e.detail.tab;
          }}
          @fs-select-event=${(e: CustomEvent<{ event: FrigateEvent }>) => {
            this.playbackEvent = e.detail.event;
            this.closeBottomSheet();
          }}
          @fs-ptz-command=${this.handlePtz}
        ></fs-bottom-sheet>
      </div>
    `;
  }
}

if (!customElements.get("frigate-station-camera-card")) {
  customElements.define("frigate-station-camera-card", FrigateStationCameraCard);
}
