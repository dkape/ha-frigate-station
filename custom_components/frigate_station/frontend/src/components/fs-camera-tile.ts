import { LitElement, css, html, nothing } from "lit";
import { FrigateStationClient, isSafeMediaUrl } from "../api/ws-client.js";
import { AdaptivePlayerController } from "../player/adaptive-player-controller.js";
import type { PlayerDataSource } from "../player/types.js";
import { obsidianThemeStyles } from "../styles/tokens.js";
import type {
  AiBadge,
  CameraLiveUiState,
  CameraMetadata,
  CameraToggleFeature,
  FrigateEvent,
  HomeAssistant,
  PanelPlaybackMode,
  PlaybackRateOption,
  PtzAction,
  PtzDirection,
  PtzInfoResponse,
} from "../types.js";
import { formatScorePercent, formatTime } from "../utils/format.js";
import {
  handleToolbarFocusin,
  handleToolbarKeydown,
} from "../utils/toolbar-nav.js";
import { ALL_QUICK_TOGGLE_FEATURES } from "./fs-quick-toggles.js";
import "./fs-zone-overlay.js";

const QUICK_TOGGLE_FEATURES: CameraToggleFeature[] = [
  ...ALL_QUICK_TOGGLE_FEATURES,
];
const PTZ_INFO_CACHE_TTL_MS = 60_000;

/**
 * High-contrast camera tile with adaptive live player (WebRTC -> MSE -> HLS -> Snapshot),
 * inline event clip playback, offline diagnostics overlay, quick toggles,
 * SVG zone overlay scaffold, 2-way audio slot, ONVIF PTZ D-pad, and action dock.
 */
export class FsCameraTile extends LitElement {
  static override properties = {
    hass: { type: Object },
    camera: { type: Object },
    go2rtcStreams: { type: Array },
    focused: { type: Boolean },
    playbackEvent: { type: Object },
    playbackMode: { type: String },
    vodTimestamp: { type: Number },
    vodPaused: { type: Boolean },
    vodPlaybackRate: { type: Number },
    vodSeekSeq: { type: Number },
    isSyncLeader: { type: Boolean },
    hasRecordingAtTimestamp: { type: Boolean },
    selectedZone: { type: String },
    highlightedZones: { type: Array },
    aiBadges: { type: Array },
    liveState: { type: Object },
    showPtz: { type: Boolean, state: true },
    showZones: { type: Boolean, state: true },
    forceSnapshotWhenOffline: { type: Boolean, state: true },
    snapshotTick: { type: Number, state: true },
    activeBbox: { type: Boolean, state: true },
    localMuted: { type: Boolean, state: true },
    ptzInfo: { type: Object, state: true },
    ptzLoading: { type: Boolean, state: true },
    ptzError: { type: String, state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare camera: CameraMetadata | null;
  declare go2rtcStreams: string[];
  declare focused: boolean;
  declare playbackEvent: FrigateEvent | null;
  declare playbackMode: PanelPlaybackMode;
  declare vodTimestamp: number;
  declare vodPaused: boolean;
  declare vodPlaybackRate: PlaybackRateOption;
  declare vodSeekSeq: number;
  declare isSyncLeader: boolean;
  declare hasRecordingAtTimestamp: boolean;
  declare selectedZone: string | null;
  declare highlightedZones: string[];
  declare aiBadges: AiBadge[];
  declare liveState: CameraLiveUiState | null;
  declare private showPtz: boolean;
  declare private showZones: boolean;
  declare private forceSnapshotWhenOffline: boolean;
  declare private snapshotTick: number;
  declare private activeBbox: boolean;
  declare private localMuted: boolean;
  declare private ptzInfo: PtzInfoResponse | null;
  declare private ptzLoading: boolean;
  declare private ptzError: string | null;

  private refreshTimer: number | null = null;
  private ptzAutoStopTimer: ReturnType<typeof setTimeout> | null = null;
  private ptzPointerActive = false;
  private suppressNextPtzClick = false;
  private readonly ptzInfoCache = new Map<
    string,
    { info: PtzInfoResponse; fetchedAt: number }
  >();
  private readonly playerController: AdaptivePlayerController;
  private readonly blurHandler = (): void => {
    void this.playerController.stopPtt();
  };
  private readonly visibilityHandler = (): void => {
    if (document.visibilityState === "hidden") {
      this.stopRefreshTimer();
    } else if (!this.hass) {
      this.startRefreshTimer();
    }
  };

  private readonly dataSourceProxy: PlayerDataSource = {
    getStreamUrls: (stream, camera) => {
      if (!this.hass) {
        return Promise.reject(new Error("HomeAssistant connection unavailable"));
      }
      return new FrigateStationClient(this.hass).getStreamUrls(stream, camera);
    },
    sendWebRtcOffer: (stream, sdp) => {
      if (!this.hass) {
        return Promise.reject(new Error("HomeAssistant connection unavailable"));
      }
      return new FrigateStationClient(this.hass).sendWebRtcOffer(stream, sdp);
    },
    getVodUrl: (camera, start, end) => {
      if (!this.hass) {
        return Promise.reject(new Error("HomeAssistant connection unavailable"));
      }
      return new FrigateStationClient(this.hass).getVodUrl(camera, start, end);
    },
  };

  private readonly handleQuickToggle = async (
    feature: CameraToggleFeature,
    enabled: boolean,
  ): Promise<void> => {
    if (!this.hass || !this.camera) {
      throw new Error("Keine Home-Assistant-Verbindung aktiv.");
    }
    await new FrigateStationClient(this.hass).toggleCameraFeature(
      this.camera.name,
      feature,
      enabled,
    );
  };

  constructor() {
    super();
    this.hass = undefined;
    this.camera = null;
    this.go2rtcStreams = [];
    this.focused = false;
    this.playbackEvent = null;
    this.playbackMode = "live";
    this.vodTimestamp = 0;
    this.vodPaused = false;
    this.vodPlaybackRate = 1;
    this.vodSeekSeq = 0;
    this.isSyncLeader = false;
    this.hasRecordingAtTimestamp = true;
    this.selectedZone = null;
    this.highlightedZones = [];
    this.aiBadges = [];
    this.liveState = null;
    this.showPtz = false;
    this.showZones = false;
    this.forceSnapshotWhenOffline = false;
    this.snapshotTick = 0;
    this.activeBbox = true;
    this.localMuted = true;
    this.ptzInfo = null;
    this.ptzLoading = false;
    this.ptzError = null;
    this.playerController = new AdaptivePlayerController(this, {
      dataSource: this.dataSourceProxy,
      onVodTimeUpdate: (unixTimestamp) => {
        if (this.isSyncLeader && this.playbackMode === "vod" && this.camera) {
          this.dispatchEvent(
            new CustomEvent("fs-playback-timeupdate", {
              detail: { camera: this.camera.name, timestamp: unixTimestamp },
              bubbles: true,
              composed: true,
            }),
          );
        }
      },
    });
  }

  static override styles = [
    obsidianThemeStyles,
    css`
      :host {
        display: block;
        container: camtile / inline-size;
      }

      .tile {
        position: relative;
        display: flex;
        flex-direction: column;
        border-radius: var(--fs-radius-sm);
        border: 1px solid rgba(255, 255, 255, 0.08);
        background: #05080f;
        overflow: clip;
      }

      .tile--focused {
        border-color: var(--fs-export);
        box-shadow: 0 0 0 1px rgba(6, 182, 212, 0.5);
      }

      .viewport {
        position: relative;
        aspect-ratio: 16 / 9;
        inline-size: 100%;
        background: #05080f;
        display: grid;
        place-items: center;
      }

      .media {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        object-fit: cover;
        background: #05080f;
      }

      .hud-top {
        position: absolute;
        inset-block-start: 0;
        inset-inline: 0;
        padding: 6px 8px;
        background: linear-gradient(to bottom, rgba(5, 8, 15, 0.78), transparent);
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        pointer-events: none;
        z-index: 3;
      }

      .hud-top > * {
        pointer-events: auto;
      }

      .hud-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }

      .hud-ai-badges {
        position: absolute;
        inset-block-end: 10px;
        inset-inline-start: 10px;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        max-inline-size: calc(100% - 20px);
        pointer-events: none;
        z-index: 3;
      }

      .zones-overlay {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 2;
      }

      .zones-badges {
        position: absolute;
        inset-block-end: 10px;
        inset-inline-start: 10px;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        z-index: 3;
        pointer-events: none;
      }

      .offline-overlay {
        position: absolute;
        inset: 0;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 16px;
        text-align: center;
        background: linear-gradient(
          180deg,
          rgba(15, 23, 42, 0.92),
          rgba(10, 14, 22, 0.96)
        );
      }

      .offline-title {
        font-size: 1rem;
        font-weight: 700;
        color: #fecaca;
      }

      .offline-sub {
        font-size: 0.82rem;
        color: var(--fs-text-secondary);
        max-inline-size: 38ch;
      }

      .offline-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: center;
      }

      .vod-gap-overlay {
        position: absolute;
        inset: 0;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 16px;
        text-align: center;
        background: rgba(5, 8, 15, 0.88);
        color: var(--fs-text-primary);
      }

      .ptz-overlay {
        position: absolute;
        inset-block-end: 10px;
        inset-inline-end: 10px;
        z-index: 4;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px;
        border-radius: var(--fs-radius-md);
        border: 1px solid var(--fs-glass-border);
        background: var(--fs-glass-hud);
        -webkit-backdrop-filter: blur(12px);
        backdrop-filter: blur(12px);
      }

      .ptz-grid {
        display: grid;
        grid-template-columns: repeat(3, var(--fs-touch-min));
        gap: 4px;
        justify-items: center;
      }

      .ptz-zoom-row,
      .ptz-presets {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        justify-content: center;
      }

      .ptz-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        font-size: 0.78rem;
        font-weight: 700;
        color: var(--fs-text-secondary);
      }

      .ptz-header-actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .ptz-status {
        max-inline-size: 24ch;
        font-size: 0.78rem;
        color: var(--fs-text-secondary);
        text-align: center;
      }

      .ptt-error-bar {
        padding: 4px 10px;
        background: rgba(69, 10, 10, 0.95);
        color: #fff1f2;
        border-block-start: 1px solid #f87171;
        font-size: 0.76rem;
        font-weight: 600;
      }

      .dock {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        scrollbar-width: none;
        align-items: center;
        gap: 3px;
        padding: 4px 8px;
        background: rgba(10, 14, 22, 0.92);
        border-block-start: 1px solid rgba(255, 255, 255, 0.06);
      }

      .dock::-webkit-scrollbar {
        display: none;
      }

      .dock .fs-btn--compact {
        background: transparent;
        border-color: transparent;
        min-inline-size: 30px;
        min-block-size: 30px;
        padding-inline: 7px;
        flex-shrink: 0;
      }

      .dock .fs-btn--compact[aria-pressed="true"] {
        background: rgba(16, 185, 129, 0.16);
        border-color: rgba(52, 211, 153, 0.36);
      }

      .dock .fs-btn--compact:hover:not([aria-disabled="true"]):not(:disabled) {
        background: rgba(255, 255, 255, 0.09);
        border-color: rgba(255, 255, 255, 0.12);
      }

      .dock-spacer {
        margin-inline-start: auto;
      }

      @container camtile (inline-size < 420px) {
        .btn-label {
          position: absolute;
          inline-size: 1px;
          block-size: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip-path: inset(50%);
          white-space: nowrap;
          border: 0;
        }
      }
    `,
  ];

  override connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener("visibilitychange", this.visibilityHandler);
    window.addEventListener("blur", this.blurHandler);
    if (!this.hass) {
      this.startRefreshTimer();
    }
  }

  override disconnectedCallback(): void {
    document.removeEventListener("visibilitychange", this.visibilityHandler);
    window.removeEventListener("blur", this.blurHandler);
    this.stopRefreshTimer();
    this.clearPtzAutoStopTimer();
    super.disconnectedCallback();
  }

  override willUpdate(changed: Map<string, unknown>): void {
    if (changed.has("camera")) {
      const prevCam = changed.get("camera") as CameraMetadata | null | undefined;
      if (prevCam?.name !== this.camera?.name) {
        this.ptzInfo = null;
        this.ptzError = null;
        this.ptzLoading = false;
        this.showPtz = false;
      }
    }

    if (this.hass && this.camera) {
      if (this.playbackEvent) {
        if (
          changed.has("hass") ||
          changed.has("camera") ||
          changed.has("playbackEvent")
        ) {
          this.stopRefreshTimer();
          this.playerController.start({
            cameraName: this.camera.name,
            enabled: this.camera.enabled,
            cameraFps: this.camera.camera_fps,
            recordEnabled: this.camera.record_enabled,
            fallbackSnapshotUrl: this.camera.snapshot_url ?? null,
            go2rtcStreams: this.go2rtcStreams,
            focused: this.focused,
            bbox: this.activeBbox,
            zones: this.showZones,
            hasPlaybackEvent: true,
          });
        }
      } else if (this.playbackMode === "vod") {
        this.stopRefreshTimer();
        const enteredVod =
          changed.has("playbackMode") && changed.get("playbackMode") !== "vod";
        const cameraChanged = changed.has("camera");
        if (enteredVod || cameraChanged || changed.has("hass")) {
          this.playerController.startVod({
            cameraName: this.camera.name,
            timestamp: this.vodTimestamp,
            paused: this.vodPaused,
            playbackRate: this.vodPlaybackRate,
            hasRecording: this.hasRecordingAtTimestamp,
            recordEnabled: this.camera.record_enabled,
            seekSeq: this.vodSeekSeq,
          });
        } else {
          if (changed.has("vodSeekSeq") || changed.has("hasRecordingAtTimestamp")) {
            this.playerController.seekVod(
              this.vodTimestamp,
              this.hasRecordingAtTimestamp,
              this.camera.record_enabled,
            );
          } else if (changed.has("vodTimestamp") && !this.isSyncLeader) {
            this.playerController.syncVodClock(
              this.vodTimestamp,
              this.vodPlaybackRate,
            );
          }
          if (changed.has("vodPaused")) {
            this.playerController.setVodPaused(this.vodPaused);
          }
          if (changed.has("vodPlaybackRate")) {
            this.playerController.setVodPlaybackRate(this.vodPlaybackRate);
          }
        }
      } else if (
        changed.has("playbackMode") &&
        changed.get("playbackMode") === "vod" &&
        this.playbackMode === "live"
      ) {
        this.stopRefreshTimer();
        this.playerController.exitVodToLive();
      } else if (
        changed.has("hass") ||
        changed.has("camera") ||
        changed.has("focused") ||
        changed.has("go2rtcStreams") ||
        changed.has("playbackEvent")
      ) {
        this.stopRefreshTimer();
        const prevCam = changed.get("camera") as CameraMetadata | null | undefined;
        const onlySameCameraUpdated =
          changed.has("camera") &&
          prevCam?.name === this.camera.name &&
          !changed.has("hass") &&
          !changed.has("focused") &&
          !changed.has("go2rtcStreams") &&
          !changed.has("playbackEvent");
        if (onlySameCameraUpdated) {
          this.playerController.updateCameraHealth(
            this.camera.enabled,
            this.camera.camera_fps,
            this.camera.record_enabled,
          );
        } else {
          this.playerController.start({
            cameraName: this.camera.name,
            enabled: this.camera.enabled,
            cameraFps: this.camera.camera_fps,
            recordEnabled: this.camera.record_enabled,
            fallbackSnapshotUrl: this.camera.snapshot_url ?? null,
            go2rtcStreams: this.go2rtcStreams,
            focused: this.focused,
            bbox: this.activeBbox,
            zones: this.showZones,
            hasPlaybackEvent: false,
          });
        }
      }
    } else if (!this.hass && changed.has("hass")) {
      this.startRefreshTimer();
    }
  }

  override updated(): void {
    if (this.hass) {
      const liveVideo = this.shadowRoot?.querySelector(
        "video.live-video",
      ) as HTMLVideoElement | null;
      this.playerController.attachVideoElement(liveVideo);
    }
  }

  private startRefreshTimer(): void {
    this.stopRefreshTimer();
    if (document.visibilityState === "hidden") return;
    this.refreshTimer = window.setInterval(() => {
      if (this.camera?.enabled && this.camera.camera_fps > 0 && !this.playbackEvent) {
        this.snapshotTick += 1;
      }
    }, 3000);
  }

  private stopRefreshTimer(): void {
    if (this.refreshTimer !== null) {
      window.clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  private get isOffline(): boolean {
    if (!this.camera) return true;
    return !this.camera.enabled || this.camera.camera_fps <= 0;
  }

  private buildSnapshotSrc(): string | null {
    const safeBase = isSafeMediaUrl(this.camera?.snapshot_url);
    if (!safeBase) return null;
    const sep = safeBase.includes("?") ? "&" : "?";
    const bboxParam = this.activeBbox ? "1" : "0";
    const zonesParam = this.showZones ? "1" : "0";
    return `${safeBase}${sep}bbox=${bboxParam}&zones=${zonesParam}&t=${this.snapshotTick}`;
  }

  private clearPtzAutoStopTimer(): void {
    if (this.ptzAutoStopTimer !== null) {
      clearTimeout(this.ptzAutoStopTimer);
      this.ptzAutoStopTimer = null;
    }
  }

  private async loadPtzInfo(forceRefresh = false): Promise<void> {
    if (!this.hass || !this.camera) return;
    const camName = this.camera.name;
    const cached = this.ptzInfoCache.get(camName);
    if (
      !forceRefresh &&
      cached &&
      Date.now() - cached.fetchedAt < PTZ_INFO_CACHE_TTL_MS
    ) {
      this.ptzInfo = cached.info;
      this.ptzError = null;
      return;
    }

    this.ptzLoading = true;
    this.ptzError = null;
    try {
      const info = await new FrigateStationClient(this.hass).getPtzInfo(camName);
      if (this.camera?.name !== camName) return;
      this.ptzInfoCache.set(camName, { info, fetchedAt: Date.now() });
      this.ptzInfo = info;
    } catch (err) {
      if (this.camera?.name !== camName) return;
      this.ptzError =
        err instanceof Error
          ? err.message
          : "Keine ONVIF-PTZ-Funktionen oder Kamera nicht erreichbar";
    } finally {
      if (this.camera?.name === camName) {
        this.ptzLoading = false;
      }
    }
  }

  private handlePtzHoldStart(
    e: PointerEvent,
    action: "move" | "zoom",
    direction: PtzDirection,
  ): void {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    this.clearPtzAutoStopTimer();
    this.ptzPointerActive = true;
    (e.currentTarget as HTMLElement | null)?.setPointerCapture?.(e.pointerId);
    this.emitPtz(action, direction);
  }

  private handlePtzHoldEnd(): void {
    if (!this.ptzPointerActive) return;
    this.ptzPointerActive = false;
    this.suppressNextPtzClick = true;
    queueMicrotask(() => {
      this.suppressNextPtzClick = false;
    });
    this.emitPtz("stop");
  }

  private handlePtzClick(action: "move" | "zoom", direction: PtzDirection): void {
    if (this.suppressNextPtzClick) {
      this.suppressNextPtzClick = false;
      return;
    }
    this.emitPtz(action, direction);
    this.clearPtzAutoStopTimer();
    this.ptzAutoStopTimer = setTimeout(() => {
      this.ptzAutoStopTimer = null;
      this.emitPtz("stop");
    }, 350);
  }

  private emitPtz(
    action: PtzAction,
    direction?: PtzDirection,
    preset?: string,
  ): void {
    if (!this.camera) return;
    this.dispatchEvent(
      new CustomEvent("fs-ptz-command", {
        detail: { camera: this.camera.name, action, direction, preset },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private emitAction(name: string, detail: Record<string, unknown> = {}): void {
    if (!this.camera) return;
    this.dispatchEvent(
      new CustomEvent(name, {
        detail: { camera: this.camera.name, ...detail },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private renderOfflineOverlay() {
    if (!this.camera) return nothing;
    return html`
      <div class="offline-overlay" role="status">
        <div class="offline-title">
          ⚠ ${this.camera.name} nicht erreichbar
        </div>
        <div class="offline-sub">
          RTSP/Pipeline-Status: ${this.camera.enabled ? "0.0 FPS (Timeout)" : "Deaktiviert"}.
          Kein aktueller Live-Stream verfügbar.
        </div>
        <div class="offline-actions">
          ${this.hass
            ? html`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact fs-btn--primary"
                  @click=${() => {
                    this.forceSnapshotWhenOffline = false;
                    this.playerController.reconnect(true);
                  }}
                >
                  Neu verbinden
                </button>
              `
            : nothing}
          <button
            type="button"
            class="fs-btn fs-btn--compact"
            @click=${() => {
              this.forceSnapshotWhenOffline = true;
              if (this.hass) {
                this.playerController.forceOfflineSnapshot();
              }
            }}
          >
            Letzter Snapshot
          </button>
          <button
            type="button"
            class="fs-btn fs-btn--compact"
            @click=${() => this.emitAction("fs-open-diagnostics")}
          >
            Diagnose
          </button>
        </div>
      </div>
    `;
  }

  private renderMediaArea() {
    if (!this.camera) return nothing;

    if (this.playbackEvent) {
      const clipUrl = isSafeMediaUrl(this.playbackEvent.clip_url);
      const snapUrl =
        isSafeMediaUrl(this.playbackEvent.snapshot_url) ??
        isSafeMediaUrl(this.playbackEvent.thumbnail_url);
      if (clipUrl) {
        return html`
          <video
            class="media"
            controls
            autoplay
            playsinline
            poster=${snapUrl ?? ""}
            src=${clipUrl}
            aria-label=${`Clip Wiedergabe ${this.camera.name}`}
          ></video>
        `;
      }
      if (snapUrl) {
        return html`
          <img
            class="media"
            src=${snapUrl}
            alt=${`Ereignis-Snapshot ${this.camera.name}`}
          />
        `;
      }
    }

    if (this.playbackMode === "vod") {
      const pState = this.playerController.state;
      const posterUrl = this.buildSnapshotSrc() ?? "";
      const isGap =
        !this.camera.record_enabled ||
        !this.hasRecordingAtTimestamp ||
        pState.vodStatus === "gap";
      return html`
        <video
          class="media live-video"
          autoplay
          playsinline
          .muted=${pState.muted}
          poster=${posterUrl}
          aria-label=${`VOD Wiedergabe ${this.camera.name}`}
        ></video>
        ${isGap
          ? html`
              <div class="vod-gap-overlay" role="status">
                <div class="offline-title">
                  ${this.camera.record_enabled
                    ? `Keine Aufnahme um ${formatTime(this.vodTimestamp)}`
                    : "Aufnahmen deaktiviert"}
                </div>
                <div class="offline-sub">
                  ${this.camera.record_enabled
                    ? `${this.camera.name} hat für diesen Zeitpunkt kein Segment.`
                    : `${this.camera.name} zeichnet derzeit nicht auf.`}
                </div>
                <button
                  type="button"
                  class="fs-btn fs-btn--compact fs-btn--primary"
                  @click=${() => this.emitAction("fs-return-live")}
                >
                  ● Zur Live
                </button>
              </div>
            `
          : nothing}
      `;
    }

    if (this.hass) {
      const pState = this.playerController.state;
      const showOffline =
        (pState.phase === "offline" ||
          (this.isOffline && pState.phase === "idle")) &&
        !this.forceSnapshotWhenOffline;
      if (showOffline) {
        return this.renderOfflineOverlay();
      }

      if (
        pState.phase === "degraded_snapshot" ||
        pState.activeTransport === "snapshot"
      ) {
        const snapSrc =
          isSafeMediaUrl(pState.snapshotSrc) ?? this.buildSnapshotSrc();
        if (!snapSrc) {
          return html`
            <div class="offline-overlay">
              <div class="offline-title">${this.camera.name}</div>
              <div class="offline-sub">Signierte Snapshot-URL nicht verfügbar.</div>
            </div>
          `;
        }
        return html`
          <img
            class="media"
            src=${snapSrc}
            alt=${`Live Ansicht ${this.camera.name}`}
          />
        `;
      }

      const posterUrl = this.buildSnapshotSrc() ?? "";
      return html`
        <video
          class="media live-video"
          autoplay
          playsinline
          .muted=${pState.muted}
          poster=${posterUrl}
          aria-label=${`Live Stream ${this.camera.name}`}
        ></video>
      `;
    }

    if (this.isOffline && !this.forceSnapshotWhenOffline) {
      return this.renderOfflineOverlay();
    }

    const snapSrc = this.buildSnapshotSrc();
    if (!snapSrc) {
      return html`
        <div class="offline-overlay">
          <div class="offline-title">${this.camera.name}</div>
          <div class="offline-sub">Signierte Snapshot-URL nicht verfügbar.</div>
        </div>
      `;
    }

    return html`
      <img
        class="media"
        src=${snapSrc}
        alt=${`Live Ansicht ${this.camera.name}`}
      />
    `;
  }

  private renderPtzOverlay() {
    if (!this.camera || !this.showPtz) return nothing;
    const cam = this.camera;
    const ptz = this.ptzInfo?.camera === cam.name ? this.ptzInfo : cam.ptz;
    const hasCapabilities =
      ptz.pan_tilt || ptz.zoom || ptz.presets.length > 0;

    return html`
      <div
        class="ptz-overlay"
        role="region"
        aria-label=${`PTZ Steuerung ${cam.name}`}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === "Escape") {
            e.preventDefault();
            this.showPtz = false;
            const toggleBtn = this.shadowRoot?.querySelector(
              'button[data-action="ptz-toggle"]',
            ) as HTMLButtonElement | null;
            toggleBtn?.focus();
          }
        }}
      >
        <div class="ptz-header">
          <span>PTZ · ${cam.name}</span>
          <div class="ptz-header-actions">
            ${this.hass
              ? html`
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    aria-label="PTZ-Capabilities aktualisieren"
                    title="PTZ-Capabilities aktualisieren"
                    @click=${() => void this.loadPtzInfo(true)}
                  >
                    ↻
                  </button>
                `
              : nothing}
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              aria-label="PTZ schließen"
              title="PTZ schließen"
              @click=${() => {
                this.showPtz = false;
              }}
            >
              ✕
            </button>
          </div>
        </div>

        ${this.ptzLoading
          ? html`<div class="ptz-status" role="status">Lade ONVIF-PTZ…</div>`
          : this.ptzError || !hasCapabilities
            ? html`
                <div class="ptz-status" role="status">
                  Keine ONVIF-PTZ-Funktionen oder Kamera nicht erreichbar
                </div>
              `
            : html`
                ${ptz.pan_tilt
                  ? html`
                      <div class="ptz-grid">
                        <span></span>
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          aria-label="PTZ hoch"
                          title="PTZ hoch"
                          @pointerdown=${(e: PointerEvent) =>
                            this.handlePtzHoldStart(e, "move", "up")}
                          @pointerup=${() => this.handlePtzHoldEnd()}
                          @pointercancel=${() => this.handlePtzHoldEnd()}
                          @lostpointercapture=${() => this.handlePtzHoldEnd()}
                          @click=${() => this.handlePtzClick("move", "up")}
                        >
                          ▲
                        </button>
                        <span></span>
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          aria-label="PTZ links"
                          title="PTZ links"
                          @pointerdown=${(e: PointerEvent) =>
                            this.handlePtzHoldStart(e, "move", "left")}
                          @pointerup=${() => this.handlePtzHoldEnd()}
                          @pointercancel=${() => this.handlePtzHoldEnd()}
                          @lostpointercapture=${() => this.handlePtzHoldEnd()}
                          @click=${() => this.handlePtzClick("move", "left")}
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact fs-btn--danger"
                          aria-label="PTZ stopp"
                          title="PTZ stopp"
                          @click=${() => {
                            this.clearPtzAutoStopTimer();
                            this.emitPtz("stop");
                          }}
                        >
                          ■
                        </button>
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          aria-label="PTZ rechts"
                          title="PTZ rechts"
                          @pointerdown=${(e: PointerEvent) =>
                            this.handlePtzHoldStart(e, "move", "right")}
                          @pointerup=${() => this.handlePtzHoldEnd()}
                          @pointercancel=${() => this.handlePtzHoldEnd()}
                          @lostpointercapture=${() => this.handlePtzHoldEnd()}
                          @click=${() => this.handlePtzClick("move", "right")}
                        >
                          ▶
                        </button>
                        <span></span>
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          aria-label="PTZ runter"
                          title="PTZ runter"
                          @pointerdown=${(e: PointerEvent) =>
                            this.handlePtzHoldStart(e, "move", "down")}
                          @pointerup=${() => this.handlePtzHoldEnd()}
                          @pointercancel=${() => this.handlePtzHoldEnd()}
                          @lostpointercapture=${() => this.handlePtzHoldEnd()}
                          @click=${() => this.handlePtzClick("move", "down")}
                        >
                          ▼
                        </button>
                        <span></span>
                      </div>
                    `
                  : nothing}
                ${ptz.zoom
                  ? html`
                      <div class="ptz-zoom-row">
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          aria-label="Zoom raus"
                          @pointerdown=${(e: PointerEvent) =>
                            this.handlePtzHoldStart(e, "zoom", "out")}
                          @pointerup=${() => this.handlePtzHoldEnd()}
                          @pointercancel=${() => this.handlePtzHoldEnd()}
                          @lostpointercapture=${() => this.handlePtzHoldEnd()}
                          @click=${() => this.handlePtzClick("zoom", "out")}
                        >
                          Zoom −
                        </button>
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          aria-label="Zoom rein"
                          @pointerdown=${(e: PointerEvent) =>
                            this.handlePtzHoldStart(e, "zoom", "in")}
                          @pointerup=${() => this.handlePtzHoldEnd()}
                          @pointercancel=${() => this.handlePtzHoldEnd()}
                          @lostpointercapture=${() => this.handlePtzHoldEnd()}
                          @click=${() => this.handlePtzClick("zoom", "in")}
                        >
                          Zoom +
                        </button>
                      </div>
                    `
                  : nothing}
                ${ptz.presets.length > 0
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
              `}
      </div>
    `;
  }

  private resolveStatusBadge(): { cls: string; text: string } {
    if (this.playbackEvent) {
      return {
        cls: "fs-pill--detection",
        text: `CLIP ${formatTime(this.playbackEvent.start_time)}`,
      };
    }

    if (this.playbackMode === "vod") {
      const pState = this.playerController.state;
      if (
        !this.camera?.record_enabled ||
        !this.hasRecordingAtTimestamp ||
        pState.vodStatus === "gap"
      ) {
        return {
          cls: "fs-pill--detection",
          text: `VOD LÜCKE · ${formatTime(this.vodTimestamp)}`,
        };
      }
      if (this.vodPaused) {
        return {
          cls: "fs-pill--vod",
          text: `VOD PAUSE · ${formatTime(this.vodTimestamp)}`,
        };
      }
      return {
        cls: "fs-pill--vod",
        text: `VOD · ${formatTime(this.vodTimestamp)}`,
      };
    }

    if (!this.hass) {
      return this.isOffline
        ? { cls: "fs-pill--offline", text: "OFFLINE" }
        : { cls: "fs-pill--live", text: "LIVE" };
    }

    const pState = this.playerController.state;
    if (
      (pState.phase === "offline" || this.isOffline) &&
      !this.forceSnapshotWhenOffline
    ) {
      return { cls: "fs-pill--offline", text: "OFFLINE" };
    }
    if (pState.phase === "degraded_snapshot") {
      return { cls: "fs-pill--detection", text: "SNAPSHOT" };
    }
    if (pState.phase === "reconnecting") {
      return { cls: "fs-pill--detection", text: "RECONNECT" };
    }
    if (pState.phase === "paused_hidden") {
      return { cls: "fs-pill--detection", text: "PAUSIERT" };
    }
    if (pState.phase === "connecting") {
      const label = (pState.activeTransport ?? "webrtc").toUpperCase();
      return { cls: "fs-pill--detection", text: `VERBINDE · ${label}` };
    }
    if (pState.phase === "playing") {
      const label = (pState.activeTransport ?? "webrtc").toUpperCase();
      const ms =
        pState.metrics.firstFrameMs !== null
          ? ` · ${pState.metrics.firstFrameMs}ms`
          : "";
      return { cls: "fs-pill--live", text: `LIVE · ${label}${ms}` };
    }
    return { cls: "fs-pill--live", text: "LIVE" };
  }

  toggleMute(): boolean {
    const pState = this.playerController.state;
    const isMuted = this.hass ? pState.muted : this.localMuted;
    const nextMuted = !isMuted;
    this.localMuted = nextMuted;
    this.playerController.setMuted(nextMuted);
    return nextMuted;
  }

  private renderAiHudBadges() {
    const motionActive = Boolean(this.liveState?.motionActive);
    const activeEntries = Object.entries(this.liveState?.activeObjects ?? {}).filter(
      ([, count]) => count > 0,
    );
    const badges = this.aiBadges ?? [];
    const zoneBadges = !this.showZones ? this.highlightedZones ?? [] : [];

    if (
      !motionActive &&
      activeEntries.length === 0 &&
      badges.length === 0 &&
      zoneBadges.length === 0
    ) {
      return nothing;
    }

    return html`
      <div class="hud-ai-badges" aria-live="polite">
        ${motionActive
          ? html`<span class="fs-pill fs-pill--alert" role="status">● Bewegung</span>`
          : nothing}
        ${activeEntries.map(
          ([label, count]) =>
            html`<span class="fs-pill fs-pill--alert">${count}× ${label}</span>`,
        )}
        ${badges.map((badge) => {
          const score = badge.score !== undefined ? formatScorePercent(badge.score) : "";
          const scoreSuffix = score ? ` · ${score}` : "";
          if (badge.type === "face") {
            return html`<span class="fs-pill fs-pill--audio">👤 ${badge.label}${scoreSuffix}</span>`;
          }
          if (badge.type === "lpr") {
            return html`<span class="fs-pill fs-pill--vod">🚗 ${badge.label}</span>`;
          }
          if (badge.type === "zone") {
            return html`<span class="fs-pill fs-pill--detection">📍 ${badge.label}</span>`;
          }
          return html`<span class="fs-pill fs-pill--detection">${badge.label}${scoreSuffix}</span>`;
        })}
        ${zoneBadges.map(
          (zone) => html`<span class="fs-pill fs-pill--detection">📍 ${zone}</span>`,
        )}
      </div>
    `;
  }

  override render() {
    if (!this.camera) {
      return nothing;
    }

    const cam = this.camera;
    const effectivePtz = this.ptzInfo?.camera === cam.name ? this.ptzInfo : cam.ptz;
    const hasPtz =
      effectivePtz.pan_tilt ||
      effectivePtz.zoom ||
      effectivePtz.presets.length > 0;
    const status = this.resolveStatusBadge();
    const pState = this.playerController.state;
    const isMuted = this.hass ? pState.muted : this.localMuted;
    const receiveAudioDisabled =
      Boolean(this.hass) &&
      pState.phase === "playing" &&
      !pState.metrics.hasAudioTrack;
    const twoWaySupported = pState.metrics.twoWayAudioSupported;
    const pttDisabledReason = this.playerController.twoWayAudio.getDisabledReason();
    const pttEnabled =
      Boolean(this.hass) && twoWaySupported && pttDisabledReason === null;
    const isPttActive =
      pState.pttState === "transmitting" || pState.pttState === "acquiring";
    const zoneDefs = cam.zone_definitions ?? [];
    const hasZones = zoneDefs.length > 0 || cam.zones.length > 0;

    return html`
      <article class="tile ${this.focused ? "tile--focused" : ""}">
        <div class="viewport">
          ${this.renderMediaArea()}

          <div class="hud-top">
            <div class="hud-meta">
              <span class="fs-pill ${status.cls}" role="status">
                <span class="fs-dot"></span>
                ${status.text}
              </span>
              <span class="fs-pill">${cam.name}</span>
              ${pState.pttState === "transmitting"
                ? html`<span class="fs-pill fs-pill--audio" role="status">🎙 TX AKTIV</span>`
                : nothing}
            </div>
            <div class="hud-meta">
              <span class="fs-pill">${cam.camera_fps.toFixed(1)} fps</span>
              ${cam.audio_enabled ? html`<span class="fs-pill">Audio AN</span>` : nothing}
            </div>
          </div>

          <fs-zone-overlay
            .camera=${cam.name}
            .zones=${zoneDefs}
            .activeZone=${this.selectedZone}
            .highlightedZones=${this.highlightedZones}
            .visible=${this.showZones && zoneDefs.length > 0}
          ></fs-zone-overlay>

          ${this.showZones && cam.zones.length > 0 && zoneDefs.length === 0
            ? html`
                <div class="zones-badges">
                  ${cam.zones.map(
                    (zone) => html`<span class="fs-pill">Zone: ${zone}</span>`,
                  )}
                </div>
              `
            : nothing}
          ${this.renderAiHudBadges()}
          ${this.renderPtzOverlay()}
        </div>

        ${pState.pttError
          ? html`
              <div class="ptt-error-bar" role="alert" aria-live="assertive">
                ${pState.pttError}
              </div>
            `
          : nothing}

        <fs-quick-toggles
          .camera=${cam}
          .isAdmin=${Boolean(this.hass?.user?.is_admin)}
          .features=${QUICK_TOGGLE_FEATURES}
          .onToggle=${this.hass ? this.handleQuickToggle : undefined}
        ></fs-quick-toggles>

        <div
          class="dock"
          role="toolbar"
          aria-label=${`Kamerasteuerung ${cam.name}`}
          @keydown=${handleToolbarKeydown}
          @focusin=${handleToolbarFocusin}
        >
          ${this.playbackEvent || this.playbackMode === "vod"
            ? html`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact fs-btn--primary"
                  tabindex="0"
                  aria-keyshortcuts="l"
                  @click=${() => this.emitAction("fs-return-live")}
                >
                  ● <span class="btn-label">Zur Live</span>
                </button>
              `
            : html`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact"
                  tabindex="0"
                  aria-pressed=${this.focused ? "true" : "false"}
                  @click=${() => this.emitAction("fs-focus-camera")}
                >
                  ⛶ <span class="btn-label">${this.focused ? "Grid" : "Fokus"}</span>
                </button>
              `}

          <button
            type="button"
            class="fs-btn fs-btn--compact"
            tabindex="-1"
            aria-pressed=${!isMuted && !receiveAudioDisabled ? "true" : "false"}
            aria-disabled=${receiveAudioDisabled ? "true" : "false"}
            aria-label=${receiveAudioDisabled
              ? "Kein Audio im aktuellen Stream"
              : isMuted
                ? "Ton einschalten"
                : "Ton stummschalten"}
            title=${receiveAudioDisabled
              ? `Kein Audio im ${(pState.activeTransport ?? "aktuellen").toUpperCase()}-Stream`
              : isMuted
                ? "Ton einschalten"
                : "Ton stummschalten"}
            @click=${() => {
              if (receiveAudioDisabled) return;
              const nextMuted = !isMuted;
              this.localMuted = nextMuted;
              this.playerController.setMuted(nextMuted);
            }}
          >
            ${isMuted || receiveAudioDisabled ? "🔇" : "🔊"} <span class="btn-label">Ton</span>
          </button>

          <button
            type="button"
            class="fs-btn fs-btn--compact ${isPttActive ? "fs-btn--ptt-active" : ""}"
            tabindex="-1"
            aria-pressed=${isPttActive ? "true" : "false"}
            aria-disabled=${pttEnabled ? "false" : "true"}
            aria-label=${isPttActive ? "TX — Sprechfunk aktiv" : "PTT — Sprechfunk (Push-to-Talk)"}
            title=${pttEnabled
              ? "Halten zum Sprechen (Leertaste/Enter zum Umschalten)"
              : (pttDisabledReason ?? "2-Wege-Audio von Kamera nicht unterstützt")}
            @pointerdown=${(e: PointerEvent) => {
              if (!pttEnabled) return;
              if (e.pointerType === "mouse" && e.button !== 0) return;
              (e.currentTarget as HTMLElement | null)?.setPointerCapture?.(e.pointerId);
              void this.playerController.startPtt();
            }}
            @pointerup=${() => {
              if (this.playerController.state.pttState !== "idle") {
                void this.playerController.stopPtt();
              }
            }}
            @pointercancel=${() => {
              if (this.playerController.state.pttState !== "idle") {
                void this.playerController.stopPtt();
              }
            }}
            @lostpointercapture=${() => {
              if (this.playerController.state.pttState !== "idle") {
                void this.playerController.stopPtt();
              }
            }}
            @keydown=${(e: KeyboardEvent) => {
              if (!pttEnabled) return;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                void this.playerController.togglePtt();
              } else if (e.key === "Escape") {
                e.preventDefault();
                void this.playerController.stopPtt();
              }
            }}
          >
            🎙 <span class="btn-label">${isPttActive ? "TX" : "PTT"}</span>
          </button>

          <button
            type="button"
            class="fs-btn fs-btn--compact"
            tabindex="-1"
            aria-label="Snapshot aktualisieren"
            title="Snapshot aktualisieren"
            @click=${() => {
              this.snapshotTick += 1;
              this.forceSnapshotWhenOffline = true;
              if (this.hass) {
                this.playerController.forceOfflineSnapshot();
              }
            }}
          >
            📷 <span class="btn-label">Snapshot</span>
          </button>

          ${hasPtz
            ? html`
                <button
                  type="button"
                  data-action="ptz-toggle"
                  class="fs-btn fs-btn--compact"
                  tabindex="-1"
                  aria-pressed=${this.showPtz ? "true" : "false"}
                  @click=${() => {
                    const next = !this.showPtz;
                    this.showPtz = next;
                    if (next) {
                      void this.loadPtzInfo(false);
                    }
                  }}
                >
                  ⌖ <span class="btn-label">PTZ</span>
                </button>
              `
            : nothing}

          <button
            type="button"
            class="fs-btn fs-btn--compact"
            tabindex="-1"
            aria-pressed=${this.showZones && hasZones ? "true" : "false"}
            aria-disabled=${hasZones ? "false" : "true"}
            title=${hasZones ? "Zonen-Overlay umschalten" : "Keine Zonen"}
            @click=${() => {
              if (!hasZones) return;
              this.showZones = !this.showZones;
            }}
          >
            ◫ <span class="btn-label">${hasZones ? "Zonen" : "Keine Zonen"}</span>
          </button>

          <button
            type="button"
            class="fs-btn fs-btn--compact dock-spacer"
            tabindex="-1"
            @click=${() => this.emitAction("fs-open-recordings")}
          >
            🎞 <span class="btn-label">Aufnahmen</span>
          </button>
        </div>
      </article>
    `;
  }
}

if (!customElements.get("fs-camera-tile")) {
  customElements.define("fs-camera-tile", FsCameraTile);
}
