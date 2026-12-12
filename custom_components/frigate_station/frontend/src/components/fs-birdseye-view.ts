import { LitElement, css, html, nothing } from "lit";
import { FrigateStationClient, isSafeMediaUrl } from "../api/ws-client.js";
import { AdaptivePlayerController } from "../player/adaptive-player-controller.js";
import type { PlayerDataSource } from "../player/types.js";
import { obsidianThemeStyles } from "../styles/tokens.js";
import type {
  BirdseyeConfig,
  BirdseyeMode,
  BirdseyeStatusResponse,
  CameraMetadata,
  FrigateEvent,
  HomeAssistant,
} from "../types.js";
import {
  handleToolbarFocusin,
  handleToolbarKeydown,
} from "../utils/toolbar-nav.js";
import "./fs-camera-tile.js";

const BIRDSEYE_MODES: readonly { mode: BirdseyeMode; label: string }[] = [
  { mode: "continuous", label: "Continuous" },
  { mode: "motion", label: "Motion" },
  { mode: "objects", label: "Objects" },
];

function normalizeBirdseyeMode(raw: unknown): BirdseyeMode {
  const s = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (s === "motion" || s === "objects") {
    return s;
  }
  return "continuous";
}

/**
 * Dual-mode Birdseye view:
 * - Mode A: Native Frigate Birdseye WebRTC -> MSE restream when stream_available === true.
 * - Mode B: Client-side Smart Activity Mosaic fallback (continuous / motion / objects)
 *   when birdseye.restream is disabled or the restream cannot connect.
 */
export class FsBirdseyeView extends LitElement {
  static override properties = {
    hass: { type: Object },
    birdseyeStatus: { type: Object },
    birdseyeConfig: { type: Object },
    cameras: { type: Array },
    events: { type: Array },
    go2rtcStreams: { type: Array },
    isAdmin: { type: Boolean },
    restreamFailed: { type: Boolean, state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare birdseyeStatus: BirdseyeStatusResponse | null;
  declare birdseyeConfig: BirdseyeConfig | null;
  declare cameras: CameraMetadata[];
  declare events: FrigateEvent[];
  declare go2rtcStreams: string[];
  declare isAdmin: boolean;
  declare private restreamFailed: boolean;

  private readonly restreamDataSource: PlayerDataSource = {
    getStreamUrls: async () => {
      const status = this.birdseyeStatus;
      const webrtcWs = isSafeMediaUrl(status?.webrtc_ws_url) ?? "";
      const mseWs = isSafeMediaUrl(status?.mse_ws_url) ?? "";
      const webrtcHttp = isSafeMediaUrl(status?.webrtc_http_url) ?? "";
      if (!webrtcWs && !mseWs) {
        throw new Error("Birdseye Restream-URLs nicht verfügbar");
      }
      return {
        stream: "birdseye",
        webrtc_http_url: webrtcHttp,
        webrtc_ws_url: webrtcWs,
        mse_ws_url: mseWs,
      };
    },
    sendWebRtcOffer: (stream, sdp) => {
      if (!this.hass) {
        return Promise.reject(new Error("HomeAssistant connection unavailable"));
      }
      return new FrigateStationClient(this.hass).sendWebRtcOffer(stream, sdp);
    },
    getVodUrl: (_camera, _start, _end) =>
      Promise.reject(new Error("Birdseye unterstützt kein VOD-HLS")),
  };

  private readonly playerController: AdaptivePlayerController;

  constructor() {
    super();
    this.hass = undefined;
    this.birdseyeStatus = null;
    this.birdseyeConfig = null;
    this.cameras = [];
    this.events = [];
    this.go2rtcStreams = [];
    this.isAdmin = false;
    this.restreamFailed = false;
    this.playerController = new AdaptivePlayerController(this, {
      dataSource: this.restreamDataSource,
      allowedTransports: ["webrtc", "mse"],
    });
  }

  static override styles = [
    obsidianThemeStyles,
    css`
      :host {
        display: block;
      }

      .birdseye-shell {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .birdseye-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border-radius: var(--fs-radius-md);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-surface);
      }

      .bar-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }

      .restream-frame {
        position: relative;
        aspect-ratio: 16 / 9;
        inline-size: 100%;
        border-radius: var(--fs-radius-md);
        border: 1px solid var(--fs-border-subtle);
        background: #05080f;
        overflow: clip;
      }

      .media {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        object-fit: contain;
        background: #05080f;
      }

      .restream-hud {
        position: absolute;
        inset-block-start: 10px;
        inset-inline: 10px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        pointer-events: none;
        z-index: 2;
      }

      .camera-jump-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .mosaic-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }

      .mosaic-tile--hero {
        grid-column: span 2;
      }

      @media (max-width: 820px) {
        .mosaic-grid {
          grid-template-columns: 1fr;
        }

        .mosaic-tile--hero {
          grid-column: span 1;
        }
      }
    `,
  ];

  private get effectiveConfig(): BirdseyeConfig {
    const statusCfg = this.birdseyeStatus?.birdseye;
    const cfg = this.birdseyeConfig;
    return {
      enabled: statusCfg?.enabled ?? cfg?.enabled ?? true,
      mode: normalizeBirdseyeMode(statusCfg?.mode ?? cfg?.mode ?? "continuous"),
      restream: statusCfg?.restream ?? cfg?.restream ?? false,
      width: statusCfg?.width ?? cfg?.width ?? 1280,
      height: statusCfg?.height ?? cfg?.height ?? 720,
    };
  }

  private get useNativeRestream(): boolean {
    return Boolean(
      this.hass &&
        this.birdseyeStatus?.stream_available === true &&
        !this.restreamFailed &&
        this.effectiveConfig.enabled,
    );
  }

  override willUpdate(changed: Map<string, unknown>): void {
    if (changed.has("birdseyeStatus") && this.birdseyeStatus?.stream_available) {
      this.restreamFailed = false;
    }

    if (this.useNativeRestream) {
      const pState = this.playerController.state;
      if (pState.phase === "offline") {
        this.restreamFailed = true;
        return;
      }
      if (
        changed.has("hass") ||
        changed.has("birdseyeStatus") ||
        changed.has("birdseyeConfig")
      ) {
        this.playerController.start({
          cameraName: "birdseye",
          enabled: true,
          cameraFps: 15,
          recordEnabled: false,
          go2rtcStreams: ["birdseye"],
          focused: true,
        });
      }
    }
  }

  override updated(): void {
    if (this.useNativeRestream) {
      const videoEl = this.shadowRoot?.querySelector(
        "video.live-video",
      ) as HTMLVideoElement | null;
      this.playerController.attachVideoElement(videoEl);
    }
  }

  private getActiveCamerasForMode(mode: BirdseyeMode): {
    heroNames: Set<string>;
    noActiveObjects: boolean;
  } {
    const nowSec = Math.floor(Date.now() / 1000);
    const windowSec = mode === "motion" ? 30 : 60;
    const active = new Set<string>();
    for (const ev of this.events) {
      const evEnd = ev.end_time ?? ev.start_time;
      if (nowSec - evEnd <= windowSec || nowSec - ev.start_time <= windowSec) {
        active.add(ev.camera);
      }
    }
    return {
      heroNames: active,
      noActiveObjects: mode === "objects" && active.size === 0,
    };
  }

  private emitMode(mode: BirdseyeMode): void {
    if (!this.isAdmin) return;
    this.dispatchEvent(
      new CustomEvent("fs-birdseye-mode", {
        detail: { mode },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private emitToggle(enabled: boolean): void {
    if (!this.isAdmin) return;
    this.dispatchEvent(
      new CustomEvent("fs-birdseye-toggle", {
        detail: { enabled },
        bubbles: true,
        composed: true,
      }),
    );
  }

  override render() {
    const cfg = this.effectiveConfig;
    const activeMode = normalizeBirdseyeMode(cfg.mode);
    const nativeMode = this.useNativeRestream;
    const pState = this.playerController.state;
    const hintText =
      this.birdseyeStatus?.restream_hint ??
      "Birdseye-Restream deaktiviert — Client-Aktivitäts-Mosaik aktiv";

    const enabledCameras = this.cameras.filter((c) => c.enabled);
    const mosaicCameras = enabledCameras.length > 0 ? enabledCameras : this.cameras;
    const activity = this.getActiveCamerasForMode(activeMode);

    return html`
      <section class="birdseye-shell" aria-label="Birdseye Übersicht">
        <div class="birdseye-bar">
          <div class="bar-group">
            <span class="fs-pill fs-pill--live">
              <span class="fs-dot"></span>
              BIRDSEYE · ${activeMode.toUpperCase()}
            </span>
            ${!nativeMode
              ? html`<span class="fs-pill fs-pill--detection">${hintText}</span>`
              : nothing}
          </div>

          <div
            class="bar-group"
            role="toolbar"
            aria-label="Birdseye Steuerung"
            @keydown=${handleToolbarKeydown}
            @focusin=${handleToolbarFocusin}
          >
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="0"
              aria-pressed=${cfg.enabled ? "true" : "false"}
              aria-disabled=${this.isAdmin ? "false" : "true"}
              title=${this.isAdmin ? "Birdseye ein-/ausschalten" : "Admin erforderlich"}
              @click=${() => this.emitToggle(!cfg.enabled)}
            >
              ${cfg.enabled ? "Birdseye AN" : "Birdseye AUS"}
            </button>

            ${BIRDSEYE_MODES.map(
              (item) => html`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact"
                  tabindex="-1"
                  aria-pressed=${activeMode === item.mode ? "true" : "false"}
                  aria-disabled=${this.isAdmin ? "false" : "true"}
                  title=${this.isAdmin ? `Modus ${item.label}` : "Admin erforderlich"}
                  @click=${() => this.emitMode(item.mode)}
                >
                  ${item.label}
                </button>
              `,
            )}

            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="-1"
              aria-label="Birdseye Status aktualisieren"
              @click=${() =>
                this.dispatchEvent(
                  new CustomEvent("fs-birdseye-refresh", {
                    bubbles: true,
                    composed: true,
                  }),
                )}
            >
              ↻
            </button>
          </div>
        </div>

        ${nativeMode
          ? html`
              <div class="restream-frame">
                <video
                  class="media live-video"
                  autoplay
                  playsinline
                  muted
                  aria-label="Birdseye Restream"
                ></video>
                <div class="restream-hud">
                  <span class="fs-pill fs-pill--live">
                    <span class="fs-dot"></span>
                    BIRDSEYE · ${(pState.activeTransport ?? "webrtc").toUpperCase()}
                  </span>
                  <span class="fs-pill">
                    ${cfg.width}×${cfg.height} · ${activeMode}
                  </span>
                </div>
              </div>

              ${mosaicCameras.length > 0
                ? html`
                    <div class="camera-jump-bar" aria-label="Kamera Fokus-Schnellwahl">
                      ${mosaicCameras.map(
                        (cam) => html`
                          <button
                            type="button"
                            class="fs-btn fs-btn--compact"
                            @click=${() =>
                              this.dispatchEvent(
                                new CustomEvent("fs-focus-camera", {
                                  detail: { camera: cam.name },
                                  bubbles: true,
                                  composed: true,
                                }),
                              )}
                          >
                            ⛶ ${cam.name}
                          </button>
                        `,
                      )}
                    </div>
                  `
                : nothing}
            `
          : html`
              ${activity.noActiveObjects
                ? html`
                    <div class="fs-banner fs-banner--warning" role="status">
                      <span>Keine aktiven Objekte — zeige Kamera-Übersicht</span>
                    </div>
                  `
                : nothing}
              <div class="mosaic-grid">
                ${mosaicCameras.map((cam) => {
                  const isHero =
                    activeMode !== "continuous" && activity.heroNames.has(cam.name);
                  return html`
                    <div class=${isHero ? "mosaic-tile--hero" : ""}>
                      <fs-camera-tile
                        .hass=${this.hass}
                        .camera=${cam}
                        .go2rtcStreams=${this.go2rtcStreams}
                        .focused=${false}
                      ></fs-camera-tile>
                    </div>
                  `;
                })}
              </div>
            `}
      </section>
    `;
  }
}

if (!customElements.get("fs-birdseye-view")) {
  customElements.define("fs-birdseye-view", FsBirdseyeView);
}
