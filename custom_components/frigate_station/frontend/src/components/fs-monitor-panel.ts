import { LitElement, css, html, nothing } from "lit";
import { FrigateStationClient, isSafeMediaUrl } from "../api/ws-client.js";
import { obsidianThemeStyles } from "../styles/tokens.js";
import type {
  ActiveTab,
  AiBadge,
  BirdseyeMode,
  BirdseyeStatusResponse,
  CameraLiveUiState,
  CameraMetadata,
  CameraToggleFeature,
  DiskPolicyStatus,
  FrigateConfigResponse,
  FrigateEvent,
  FrigateReview,
  FrigateStats,
  HomeAssistant,
  LayoutMode,
  PlaybackRateOption,
  PtzAction,
  PtzDirection,
  RecordingSegment,
  WsPushMessage,
  ZoomWindowMinutes,
} from "../types.js";
import {
  createInitialLivePanelState,
  pruneExpiredAiBadges,
  reduceWsPushMessage,
} from "../state/live-push-reducer.js";
import { resolveGlobalShortcut } from "../utils/keyboard-shortcuts.js";
import {
  createInitialSyncPlaybackState,
  hasSegmentAt,
  reduceReturnToLive,
  reduceSeek,
  selectSyncLeaderCamera,
  shouldAutoReturnToLive,
  type SyncPlaybackState,
} from "../state/sync-playback.js";
import { applyCameraFeatureToggle } from "./fs-quick-toggles.js";
import {
  computeStorageStatus,
  formatScorePercent,
  formatTime,
} from "../utils/format.js";
import { ZOOM_WINDOWS_SEC } from "../utils/timeline-math.js";
import {
  handleToolbarFocusin,
  handleToolbarKeydown,
} from "../utils/toolbar-nav.js";
import "./fs-birdseye-view.js";
import "./fs-camera-tile.js";
import "./fs-event-explorer.js";
import "./fs-system-status.js";
import "./fs-timeline-bar.js";

/**
 * Main Sidebar Panel ("Monitor Center") with 3-zone Synology Surveillance Station
 * layout, embedded 24/7 timeline, live event drawer, Event Explorer, and System AI view.
 */
export class FrigateStationPanel extends LitElement {
  static override properties = {
    hass: { type: Object },
    narrow: { type: Boolean },
    activeTab: { type: String, state: true },
    layoutMode: { type: String, state: true },
    focusedCamera: { type: String, state: true },
    selectedCamera: { type: String, state: true },
    cameraSearch: { type: String, state: true },
    drawerFilter: { type: String, state: true },
    drawerOpen: { type: Boolean, state: true },
    railOpen: { type: Boolean, state: true },
    loading: { type: Boolean, state: true },
    errorMessage: { type: String, state: true },
    config: { type: Object, state: true },
    events: { type: Array, state: true },
    reviews: { type: Array, state: true },
    stats: { type: Object, state: true },
    segments: { type: Array, state: true },
    segmentsByCamera: { type: Object, state: true },
    syncPlayback: { type: Object, state: true },
    birdseyeStatus: { type: Object, state: true },
    liveAnnouncement: { type: String, state: true },
    playbackEventsByCamera: { type: Object, state: true },
    timelineTimestamp: { type: Number, state: true },
    isLive: { type: Boolean, state: true },
    zoomMinutes: { type: Number, state: true },
    selectedZoneFilter: { type: Object, state: true },
    highlightedZonesByCamera: { type: Object, state: true },
    liveCameraStatus: { type: Object, state: true },
    aiBadgesByCamera: { type: Object, state: true },
    frigateOnline: { type: Boolean, state: true },
    pushActive: { type: Boolean, state: true },
    exportDialog: { type: Object, state: true },
    eventsSubTab: { type: String, state: true },
    exportVaultRefreshKey: { type: Number, state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare narrow: boolean;
  declare private activeTab: ActiveTab;
  declare private layoutMode: LayoutMode;
  declare private focusedCamera: string | null;
  declare private selectedCamera: string | null;
  declare private cameraSearch: string;
  declare private drawerFilter: "all" | "alerts";
  declare private drawerOpen: boolean;
  declare private railOpen: boolean;
  declare private loading: boolean;
  declare private errorMessage: string | null;
  declare private config: FrigateConfigResponse | null;
  declare private events: FrigateEvent[];
  declare private reviews: FrigateReview[];
  declare private stats: FrigateStats | null;
  declare private segments: RecordingSegment[];
  declare private segmentsByCamera: Record<string, RecordingSegment[]>;
  declare private syncPlayback: SyncPlaybackState;
  declare private birdseyeStatus: BirdseyeStatusResponse | null;
  declare private liveAnnouncement: string;
  declare private playbackEventsByCamera: Record<string, FrigateEvent>;
  declare private timelineTimestamp: number;
  declare private isLive: boolean;
  declare private zoomMinutes: ZoomWindowMinutes;
  declare private selectedZoneFilter: { camera: string; zone: string } | null;
  declare private highlightedZonesByCamera: Record<string, string[]>;
  declare private liveCameraStatus: Record<string, CameraLiveUiState>;
  declare private aiBadgesByCamera: Record<string, AiBadge[]>;
  declare private frigateOnline: boolean;
  declare private pushActive: boolean;
  declare private exportDialog: {
    camera: string;
    startTs: number;
    endTs: number;
    name: string;
    source: "recordings" | "preview";
    chapters: "none" | "recording_segments" | "review_items";
    submitting: boolean;
    error: string | null;
  } | null;
  declare private eventsSubTab: "all" | "exports";
  declare private exportVaultRefreshKey: number;

  private loadedForHass = false;
  private previousLayoutBeforeBirdseye: LayoutMode = "2x2";
  private unsubscribeEvents: (() => void) | null = null;
  private subscribingPromise: Promise<void> | null = null;
  private liveTickTimer: ReturnType<typeof setInterval> | null = null;
  private syntheticVodTimer: ReturnType<typeof setInterval> | null = null;
  private fallbackPollTimer: ReturnType<typeof setInterval> | null = null;
  private badgePruneTimer: ReturnType<typeof setInterval> | null = null;
  private readonly segmentCache = new Map<
    string,
    { segments: RecordingSegment[]; fetchedAtMs: number }
  >();
  private readonly segmentInFlight = new Map<
    string,
    Promise<RecordingSegment[]>
  >();
  private readonly zoneHighlightTimers = new Map<
    string,
    ReturnType<typeof setTimeout>
  >();
  private readonly keydownHandler = (event: KeyboardEvent): void => {
    const action = resolveGlobalShortcut(event, {
      activeTab: this.activeTab,
      hasFocusedCamera: Boolean(this.focusedCamera),
    });
    if (!action) return;

    switch (action.type) {
      case "return_live":
        this.returnToLive();
        break;
      case "toggle_play_pause":
        event.preventDefault();
        this.handleTogglePause(new CustomEvent("fs-toggle-pause", { detail: {} }));
        break;
      case "seek_step":
        event.preventDefault();
        this.stepTimeline(action.deltaSeconds);
        break;
      case "toggle_birdseye":
        this.toggleBirdseyeLayout();
        break;
      case "toggle_mute":
        this.toggleSelectedCameraMute();
        break;
      case "focus_camera": {
        const cam = this.cameras[action.index];
        if (cam) {
          this.focusedCamera = cam.name;
          this.selectedCamera = cam.name;
        }
        break;
      }
      case "escape":
        this.focusedCamera = null;
        break;
    }
  };

  private readonly visibilityChangeHandler = (): void => {
    if (document.visibilityState === "hidden") {
      this.stopFallbackPollTimer();
    } else {
      this.syncPollingFallback();
    }
  };

  private readonly onlineHandler = (): void => {
    void this.loadAll();
  };

  constructor() {
    super();
    this.narrow = false;
    this.activeTab = "monitor";
    this.layoutMode = "2x2";
    this.focusedCamera = null;
    this.selectedCamera = null;
    this.cameraSearch = "";
    this.drawerFilter = "all";
    this.drawerOpen = true;
    this.railOpen = false;
    this.loading = false;
    this.errorMessage = null;
    this.config = null;
    this.events = [];
    this.reviews = [];
    this.stats = null;
    this.segments = [];
    this.segmentsByCamera = {};
    const nowSec = Math.floor(Date.now() / 1000);
    this.syncPlayback = createInitialSyncPlaybackState(nowSec, 60);
    this.birdseyeStatus = null;
    this.liveAnnouncement = "";
    this.playbackEventsByCamera = {};
    this.timelineTimestamp = nowSec;
    this.isLive = true;
    this.zoomMinutes = 60;
    this.selectedZoneFilter = null;
    this.highlightedZonesByCamera = {};
    const initialLive = createInitialLivePanelState();
    this.liveCameraStatus = initialLive.liveCameraStatus;
    this.aiBadgesByCamera = initialLive.aiBadgesByCamera;
    this.frigateOnline = initialLive.frigateOnline;
    this.pushActive = false;
    this.exportDialog = null;
    this.eventsSubTab = "all";
    this.exportVaultRefreshKey = 0;
  }

  static override styles = [
    obsidianThemeStyles,
    css`
      :host {
        display: block;
        min-block-size: 100dvh;
        min-inline-size: 0;
        max-inline-size: 100%;
        overflow-x: clip;
        background: var(--fs-bg-canvas);
        color: var(--fs-text-primary);
      }

      .app-shell {
        display: grid;
        grid-template-rows: auto 1fr;
        min-block-size: 100dvh;
        min-inline-size: 0;
        max-inline-size: 100%;
      }

      .topbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 6px 10px;
        background: var(--fs-bg-surface);
        border-block-end: 1px solid var(--fs-border-hairline);
        min-inline-size: 0;
      }

      .brand {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.92rem;
        font-weight: 800;
        letter-spacing: 0.03em;
      }

      .nav-tabs,
      .topbar-right {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        min-inline-size: 0;
      }

      .workspace {
        display: grid;
        grid-template-columns: 210px minmax(0, 1fr) 280px;
        gap: 8px;
        padding: 8px;
        align-items: start;
        min-inline-size: 0;
        max-inline-size: 100%;
      }

      .workspace--no-drawer {
        grid-template-columns: 210px minmax(0, 1fr);
      }

      .rail,
      .drawer {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 8px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        min-inline-size: 0;
      }

      .section-title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 0.8rem;
        font-weight: 800;
        letter-spacing: 0.04em;
        color: var(--fs-text-muted);
        text-transform: uppercase;
      }

      .cam-search {
        inline-size: 100%;
        min-block-size: 34px;
        padding: 6px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(255, 255, 255, 0.04);
        color: var(--fs-text-primary);
        font-size: 0.8rem;
      }

      .cam-list {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .cam-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        inline-size: 100%;
        text-align: start;
        background: transparent;
        border-color: transparent;
        min-block-size: 34px;
        padding: 5px 8px;
      }

      .stage {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-inline-size: 0;
        max-inline-size: 100%;
      }

      .stage-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 6px 8px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
      }

      .toolbar-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }

      .grid-1x1 {
        display: grid;
        grid-template-columns: 1fr;
        gap: 8px;
      }

      .grid-2x2 {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }

      .grid-1plus3 {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }

      .grid-1plus3 > :first-child {
        grid-column: 1 / -1;
      }

      .drawer-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-block-size: 66dvh;
        overflow-y: auto;
        overscroll-behavior: contain;
      }

      .drawer-item {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
      }

      .drawer-item-row {
        display: flex;
        gap: 8px;
        align-items: center;
      }

      .drawer-thumb {
        inline-size: 76px;
        block-size: 48px;
        border-radius: 6px;
        object-fit: cover;
        background: #05080f;
        flex-shrink: 0;
      }

      .drawer-meta {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-inline-size: 0;
        font-size: 0.82rem;
      }

      .drawer-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .disk-box {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
        font-size: 0.82rem;
      }

      .disk-meter {
        inline-size: 100%;
        block-size: 8px;
        border-radius: 999px;
        background: #0b1220;
        overflow: clip;
      }

      .disk-fill {
        block-size: 100%;
        background: var(--fs-accent-live);
      }

      .disk-fill--warning {
        background: var(--fs-detection);
      }

      .disk-fill--critical {
        background: var(--fs-alert);
      }

      .content-page {
        padding: 8px 10px;
        min-inline-size: 0;
        max-inline-size: 100%;
      }

      .mobile-rail-toggle {
        display: none;
      }

      @media (max-width: 1180px) {
        .workspace,
        .workspace--no-drawer {
          grid-template-columns: 200px minmax(0, 1fr);
        }

        .drawer {
          grid-column: 1 / -1;
        }
      }

      @media (max-width: 820px) {
        .mobile-rail-toggle {
          display: inline-flex;
        }

        .workspace,
        .workspace--no-drawer {
          grid-template-columns: 1fr;
          padding: 4px;
          gap: 6px;
        }

        .content-page {
          padding: 6px;
        }

        .rail--collapsed {
          display: none;
        }

        .grid-2x2,
        .grid-1plus3 {
          grid-template-columns: 1fr;
        }
      }

      .show-sm {
        display: none;
      }

      @media (max-width: 640px) {
        .topbar {
          padding: 6px 8px;
          gap: 6px;
        }

        .brand {
          font-size: 0.84rem;
          gap: 6px;
        }

        .nav-tabs {
          order: 3;
          inline-size: 100%;
          justify-content: stretch;
        }

        .nav-tabs .fs-segmented__btn {
          flex: 1 1 0;
          padding: 4px 6px;
          font-size: 0.74rem;
          min-inline-size: 0;
        }

        .hide-sm {
          display: none;
        }

        .show-sm {
          display: inline;
        }

        .topbar-right .fs-pill {
          padding: 3px 7px;
          font-size: 0.7rem;
        }
      }

      .export-modal {
        border: 1px solid var(--fs-border-subtle);
        border-radius: var(--fs-radius-md);
        background: var(--fs-bg-surface);
        color: var(--fs-text-primary);
        padding: 18px;
        max-inline-size: 460px;
        inline-size: min(460px, 92vw);
      }

      .export-modal::backdrop {
        background: rgba(2, 6, 23, 0.72);
      }

      .export-form {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .export-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 0.85rem;
      }

      .export-field input,
      .export-field select {
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-canvas);
        color: var(--fs-text-primary);
      }

      .export-dialog-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 6px;
      }

      .export-warning {
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid rgba(248, 113, 113, 0.55);
        background: rgba(248, 113, 113, 0.14);
        color: #fecaca;
        font-size: 0.82rem;
      }
    `,
  ];

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener("keydown", this.keydownHandler);
    document.addEventListener("visibilitychange", this.visibilityChangeHandler);
    window.addEventListener("online", this.onlineHandler);
    this.startTimers();
    if (this.hass && !this.loadedForHass) {
      void this.loadAll();
    }
  }

  override disconnectedCallback(): void {
    window.removeEventListener("keydown", this.keydownHandler);
    document.removeEventListener("visibilitychange", this.visibilityChangeHandler);
    window.removeEventListener("online", this.onlineHandler);
    this.stopTimers();
    this.stopFallbackPollTimer();
    this.unsubscribeEvents?.();
    this.unsubscribeEvents = null;
    this.subscribingPromise = null;
    this.pushActive = false;
    for (const timer of this.zoneHighlightTimers.values()) {
      clearTimeout(timer);
    }
    this.zoneHighlightTimers.clear();
    super.disconnectedCallback();
  }

  override updated(changed: Map<string, unknown>): void {
    if (changed.has("hass") && this.hass && !this.loadedForHass) {
      void this.loadAll();
    }
  }

  private get client(): FrigateStationClient | null {
    return this.hass ? new FrigateStationClient(this.hass) : null;
  }

  private get cameras(): CameraMetadata[] {
    return this.config?.cameras ?? [];
  }

  private get filteredRailCameras(): CameraMetadata[] {
    const q = this.cameraSearch.trim().toLowerCase();
    if (!q) return this.cameras;
    return this.cameras.filter((c) => c.name.toLowerCase().includes(q));
  }

  private get visibleGridCameras(): CameraMetadata[] {
    if (this.focusedCamera) {
      const match = this.cameras.find((c) => c.name === this.focusedCamera);
      return match ? [match] : this.cameras;
    }
    if (this.layoutMode === "1x1") {
      const target =
        this.cameras.find((c) => c.name === this.selectedCamera) ??
        this.cameras[0];
      return target ? [target] : [];
    }
    if (this.layoutMode === "birdseye") {
      return this.cameras.slice(0, 4);
    }
    if (this.layoutMode === "2x2") {
      return this.cameras.slice(0, 4);
    }
    return this.cameras.slice(0, 4);
  }

  private get vodTargetCameras(): CameraMetadata[] {
    if (this.syncPlayback.coupled || this.focusedCamera) {
      return this.visibleGridCameras;
    }
    const activeName =
      this.focusedCamera ?? this.selectedCamera ?? this.cameras[0]?.name;
    const match = this.cameras.find((c) => c.name === activeName);
    return match ? [match] : this.visibleGridCameras.slice(0, 1);
  }

  private startTimers(): void {
    this.stopTimers();
    this.liveTickTimer = setInterval(() => {
      if (this.syncPlayback.mode === "live" && !this.syncPlayback.scrubbing) {
        const nowSec = Math.floor(Date.now() / 1000);
        const span = ZOOM_WINDOWS_SEC[this.zoomMinutes] ?? 3600;
        this.syncPlayback = {
          ...this.syncPlayback,
          anchorTimestamp: nowSec,
          windowStart: Math.max(0, nowSec - span),
          windowEnd: nowSec,
        };
        this.timelineTimestamp = nowSec;
      }
    }, 1000);

    this.syntheticVodTimer = setInterval(() => {
      if (this.syncPlayback.mode !== "vod" || this.syncPlayback.paused) return;
      const targets = this.vodTargetCameras;
      const leaderHasRecording = targets.some(
        (cam) =>
          cam.name === this.syncPlayback.leaderCamera &&
          cam.record_enabled &&
          hasSegmentAt(
            this.segmentsByCamera[cam.name],
            this.syncPlayback.anchorTimestamp,
          ),
      );
      if (leaderHasRecording) return;

      const nextTs =
        this.syncPlayback.anchorTimestamp + 0.25 * this.syncPlayback.playbackRate;
      const nowSec = Math.floor(Date.now() / 1000);
      if (shouldAutoReturnToLive(nextTs, nowSec)) {
        this.returnToLive();
        return;
      }
      this.syncPlayback = {
        ...this.syncPlayback,
        anchorTimestamp: nextTs,
      };
      this.timelineTimestamp = nextTs;
    }, 250);

    this.badgePruneTimer = setInterval(() => {
      const pruned = pruneExpiredAiBadges(this.aiBadgesByCamera, Date.now());
      if (pruned !== this.aiBadgesByCamera) {
        this.aiBadgesByCamera = pruned;
      }
    }, 5_000);
  }

  private stopTimers(): void {
    if (this.liveTickTimer !== null) {
      clearInterval(this.liveTickTimer);
      this.liveTickTimer = null;
    }
    if (this.syntheticVodTimer !== null) {
      clearInterval(this.syntheticVodTimer);
      this.syntheticVodTimer = null;
    }
    if (this.badgePruneTimer !== null) {
      clearInterval(this.badgePruneTimer);
      this.badgePruneTimer = null;
    }
  }

  private stopFallbackPollTimer(): void {
    if (this.fallbackPollTimer !== null) {
      clearInterval(this.fallbackPollTimer);
      this.fallbackPollTimer = null;
    }
  }

  private syncPollingFallback(): void {
    const mqttLive = Boolean(this.config?.mqtt_connected) && this.pushActive;
    if (mqttLive || document.visibilityState === "hidden" || !this.hass) {
      this.stopFallbackPollTimer();
      return;
    }
    if (this.fallbackPollTimer !== null) {
      return;
    }
    this.fallbackPollTimer = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      void this.pollFallbackSnapshot();
    }, 30_000);
  }

  private async pollFallbackSnapshot(): Promise<void> {
    const client = this.client;
    if (!client) return;
    try {
      const [events, reviews, stats] = await Promise.all([
        client.listEvents({ limit: 50 }),
        client.listReviews({ limit: 50 }),
        client.getSystemStats(),
      ]);
      this.events = events;
      this.reviews = reviews;
      this.stats = stats;
    } catch {
      // Keep current state on transient fallback poll failure
    }
  }

  async loadAll(): Promise<void> {
    const client = this.client;
    if (!client) return;
    this.loadedForHass = true;
    this.loading = true;
    this.errorMessage = null;

    try {
      const [cfg, events, reviews, stats] = await Promise.all([
        client.getConfig(),
        client.listEvents({ limit: 50 }),
        client.listReviews({ limit: 50 }),
        client.getSystemStats(),
      ]);
      this.config = cfg;
      this.events = events;
      this.reviews = reviews;
      this.stats = stats;
      if (!this.selectedCamera && cfg.cameras.length > 0) {
        this.selectedCamera = cfg.cameras[0].name;
      }
      await this.loadSegmentsForVisibleCameras();
      if (this.layoutMode === "birdseye") {
        await this.loadBirdseyeStatus();
      }
      await this.ensureEventSubscription();
      this.syncPollingFallback();
    } catch (err) {
      this.errorMessage =
        err instanceof Error ? err.message : "Fehler beim Laden der Frigate-Daten";
    } finally {
      this.loading = false;
    }
  }

  private async ensureEventSubscription(): Promise<void> {
    if (this.unsubscribeEvents) {
      this.pushActive = true;
      return;
    }
    if (!this.hass?.connection?.subscribeMessage) {
      this.pushActive = false;
      return;
    }
    if (this.subscribingPromise) {
      return this.subscribingPromise;
    }
    const client = this.client;
    if (!client) return;

    this.subscribingPromise = (async () => {
      try {
        this.unsubscribeEvents = await client.subscribeEvents(
          [
            "events",
            "reviews",
            "tracked_objects",
            "stats",
            "camera_state",
            "availability",
          ],
          (msg) => this.handleWsPushMessage(msg),
        );
        this.pushActive = true;
      } catch {
        // Fail-safe: live push subscription is optional when WS subscribe is unavailable
        this.pushActive = false;
      } finally {
        this.subscribingPromise = null;
        this.syncPollingFallback();
      }
    })();

    return this.subscribingPromise;
  }

  private handleWsPushMessage(msg: WsPushMessage): void {
    const result = reduceWsPushMessage(
      {
        config: this.config,
        events: this.events,
        reviews: this.reviews,
        stats: this.stats,
        liveCameraStatus: this.liveCameraStatus,
        aiBadgesByCamera: this.aiBadgesByCamera,
        frigateOnline: this.frigateOnline,
      },
      msg,
      Date.now(),
    );

    const next = result.state;
    if (next.config !== this.config) this.config = next.config;
    if (next.events !== this.events) this.events = next.events;
    if (next.reviews !== this.reviews) this.reviews = next.reviews;
    if (next.stats !== this.stats) this.stats = next.stats;
    if (next.liveCameraStatus !== this.liveCameraStatus) {
      this.liveCameraStatus = next.liveCameraStatus;
    }
    if (next.aiBadgesByCamera !== this.aiBadgesByCamera) {
      this.aiBadgesByCamera = next.aiBadgesByCamera;
    }
    if (next.frigateOnline !== this.frigateOnline) {
      this.frigateOnline = next.frigateOnline;
    }

    if (result.highlightZones) {
      this.highlightCameraZones(
        result.highlightZones.camera,
        result.highlightZones.zones,
        8_000,
      );
    }
    if (result.invalidateTimelineSegments) {
      this.segmentCache.clear();
    }
    if (result.triggerSoftResync) {
      void this.loadAll();
    }
  }

  private highlightCameraZones(
    camera: string,
    zones: string[],
    durationMs: number,
  ): void {
    const prevTimer = this.zoneHighlightTimers.get(camera);
    if (prevTimer !== undefined) {
      clearTimeout(prevTimer);
    }
    this.highlightedZonesByCamera = {
      ...this.highlightedZonesByCamera,
      [camera]: zones,
    };
    const timer = setTimeout(() => {
      this.zoneHighlightTimers.delete(camera);
      const next = { ...this.highlightedZonesByCamera };
      delete next[camera];
      this.highlightedZonesByCamera = next;
    }, durationMs);
    this.zoneHighlightTimers.set(camera, timer);
  }

  private handleZoneSelect(
    e: CustomEvent<{ camera: string; zone: string; selected: boolean }>,
  ): void {
    const { camera, zone, selected } = e.detail;
    if (selected) {
      this.selectedZoneFilter = { camera, zone };
      this.drawerOpen = true;
    } else {
      this.selectedZoneFilter = null;
    }
  }

  private async fetchCameraSegmentsCached(
    camera: string,
    windowStart: number,
    windowEnd: number,
  ): Promise<RecordingSegment[]> {
    const client = this.client;
    if (!client) return [];
    const bucketKey = `${camera}:${this.zoomMinutes}:${Math.floor(windowStart / 60)}`;
    const nowMs = Date.now();
    const cached = this.segmentCache.get(bucketKey);
    if (cached && nowMs - cached.fetchedAtMs < 60_000) {
      return cached.segments;
    }
    const existing = this.segmentInFlight.get(bucketKey);
    if (existing) {
      return existing;
    }

    const promise = client
      .getRecordingSegments(camera, windowStart, windowEnd)
      .then((segs) => {
        this.segmentCache.set(bucketKey, { segments: segs, fetchedAtMs: Date.now() });
        this.segmentInFlight.delete(bucketKey);
        return segs;
      })
      .catch(() => {
        this.segmentInFlight.delete(bucketKey);
        return this.segmentsByCamera[camera] ?? [];
      });

    this.segmentInFlight.set(bucketKey, promise);
    return promise;
  }

  private async loadSegmentsForVisibleCameras(): Promise<void> {
    const client = this.client;
    if (!client) return;
    const targets =
      this.layoutMode === "birdseye"
        ? this.cameras.slice(0, 8)
        : this.visibleGridCameras;
    if (targets.length === 0) return;

    const now = Math.floor(Date.now() / 1000);
    const span = ZOOM_WINDOWS_SEC[this.zoomMinutes] ?? 3600;
    const winStart =
      this.syncPlayback.mode === "vod" ? this.syncPlayback.windowStart : now - span;
    const winEnd =
      this.syncPlayback.mode === "vod" ? this.syncPlayback.windowEnd : now;

    const results = await Promise.allSettled(
      targets.map(async (cam) => ({
        camera: cam.name,
        segments: await this.fetchCameraSegmentsCached(cam.name, winStart, winEnd),
      })),
    );

    const nextMap: Record<string, RecordingSegment[]> = { ...this.segmentsByCamera };
    for (const res of results) {
      if (res.status === "fulfilled") {
        nextMap[res.value.camera] = res.value.segments;
      }
    }
    this.segmentsByCamera = nextMap;
    const activeCam =
      this.focusedCamera ?? this.selectedCamera ?? targets[0]?.name;
    this.segments = (activeCam ? nextMap[activeCam] : undefined) ?? [];
  }

  private async loadBirdseyeStatus(): Promise<void> {
    const client = this.client;
    if (!client) return;
    try {
      const status = await client.getBirdseye();
      this.birdseyeStatus = status;
    } catch {
      // Keep fallback mosaic active when birdseye status query fails
    }
  }

  private setLayoutMode(mode: LayoutMode): void {
    if (mode !== "birdseye") {
      this.previousLayoutBeforeBirdseye = mode;
    }
    this.focusedCamera = null;
    this.layoutMode = mode;
    void this.loadSegmentsForVisibleCameras();
    if (mode === "birdseye") {
      void this.loadBirdseyeStatus();
    }
  }

  private toggleBirdseyeLayout(): void {
    if (this.layoutMode === "birdseye" && !this.focusedCamera) {
      this.setLayoutMode(this.previousLayoutBeforeBirdseye);
    } else {
      this.setLayoutMode("birdseye");
    }
  }

  private async handleBirdseyeMode(
    e: CustomEvent<{ mode: BirdseyeMode }>,
  ): Promise<void> {
    const client = this.client;
    if (!client) return;
    try {
      await client.setBirdseyeMode(e.detail.mode);
      if (this.config?.birdseye) {
        this.config = {
          ...this.config,
          birdseye: { ...this.config.birdseye, mode: e.detail.mode },
        };
      }
      if (this.birdseyeStatus) {
        this.birdseyeStatus = {
          ...this.birdseyeStatus,
          birdseye: { ...this.birdseyeStatus.birdseye, mode: e.detail.mode },
        };
      }
    } catch (err) {
      this.errorMessage =
        err instanceof Error ? err.message : "Birdseye-Modus Update fehlgeschlagen";
    }
  }

  private async handleBirdseyeToggle(
    e: CustomEvent<{ enabled: boolean }>,
  ): Promise<void> {
    const client = this.client;
    if (!client) return;
    try {
      await client.toggleBirdseye(e.detail.enabled);
      if (this.config?.birdseye) {
        this.config = {
          ...this.config,
          birdseye: { ...this.config.birdseye, enabled: e.detail.enabled },
        };
      }
      if (this.birdseyeStatus) {
        this.birdseyeStatus = {
          ...this.birdseyeStatus,
          birdseye: {
            ...this.birdseyeStatus.birdseye,
            enabled: e.detail.enabled,
          },
        };
      }
    } catch (err) {
      this.errorMessage =
        err instanceof Error ? err.message : "Birdseye-Toggle fehlgeschlagen";
    }
  }

  private playEventInTile(ev: FrigateEvent): void {
    this.playbackEventsByCamera = {
      ...this.playbackEventsByCamera,
      [ev.camera]: ev,
    };
    this.selectedCamera = ev.camera;
    this.timelineTimestamp = ev.start_time;
    this.isLive = false;
    this.syncPlayback = {
      ...this.syncPlayback,
      mode: "clip",
      anchorTimestamp: ev.start_time,
    };
    this.activeTab = "monitor";
  }

  private returnToLive(camera?: string): void {
    if (camera && this.syncPlayback.mode !== "vod") {
      const next = { ...this.playbackEventsByCamera };
      delete next[camera];
      this.playbackEventsByCamera = next;
      if (Object.keys(next).length === 0) {
        this.isLive = true;
        const nowSec = Math.floor(Date.now() / 1000);
        this.syncPlayback = reduceReturnToLive(
          this.syncPlayback,
          nowSec,
          this.zoomMinutes,
        );
        this.timelineTimestamp = nowSec;
      }
      return;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    this.playbackEventsByCamera = {};
    this.isLive = true;
    this.syncPlayback = reduceReturnToLive(
      this.syncPlayback,
      nowSec,
      this.zoomMinutes,
    );
    this.timelineTimestamp = nowSec;
    this.liveAnnouncement = "Zurück im Live-Modus";
  }

  private handleCameraToggle(
    e: CustomEvent<{
      camera: string;
      feature: CameraToggleFeature;
      enabled: boolean;
    }>,
  ): void {
    if (!this.config) return;
    const { camera, feature, enabled } = e.detail;
    this.config = {
      ...this.config,
      cameras: this.config.cameras.map((cam) =>
        cam.name === camera
          ? applyCameraFeatureToggle(cam, feature, enabled)
          : cam,
      ),
    };
  }

  private async handlePtzCommand(
    e: CustomEvent<{
      camera: string;
      action: PtzAction;
      direction?: PtzDirection;
      preset?: string;
    }>,
  ): Promise<void> {
    const client = this.client;
    if (!client) return;
    try {
      await client.sendPtzCommand({
        camera: e.detail.camera,
        action: e.detail.action,
        direction: e.detail.direction,
        preset: e.detail.preset,
      });
    } catch (err) {
      this.errorMessage =
        err instanceof Error ? err.message : "PTZ-Befehl fehlgeschlagen";
    }
  }

  private async handleRetainEvent(
    e: CustomEvent<{ eventId: string; retain: boolean }>,
  ): Promise<void> {
    const client = this.client;
    if (!client) return;
    try {
      await client.setEventRetain(e.detail.eventId, e.detail.retain);
      this.events = this.events.map((ev) =>
        ev.id === e.detail.eventId
          ? { ...ev, retain_indefinitely: e.detail.retain }
          : ev,
      );
    } catch (err) {
      this.errorMessage =
        err instanceof Error ? err.message : "Retain-Update fehlgeschlagen";
    }
  }

  private async handleDeleteEvent(
    e: CustomEvent<{ eventId: string }>,
  ): Promise<void> {
    const client = this.client;
    if (!client) return;
    try {
      await client.deleteEvent(e.detail.eventId);
      this.events = this.events.filter((ev) => ev.id !== e.detail.eventId);
    } catch (err) {
      this.errorMessage =
        err instanceof Error ? err.message : "Löschen fehlgeschlagen";
    }
  }

  private async handleMarkReviewed(reviewIds: string[]): Promise<void> {
    const client = this.client;
    if (!client || reviewIds.length === 0) return;
    try {
      await client.markReviewed(reviewIds, true);
      const idSet = new Set(reviewIds);
      this.reviews = this.reviews.map((rev) =>
        idSet.has(rev.id) ? { ...rev, has_been_reviewed: true } : rev,
      );
    } catch (err) {
      this.errorMessage =
        err instanceof Error ? err.message : "Review-Status Update fehlgeschlagen";
    }
  }

  private handleScrubPreview(e: CustomEvent<{ timestamp: number }>): void {
    const ts = e.detail.timestamp;
    this.syncPlayback = {
      ...this.syncPlayback,
      scrubbing: true,
      anchorTimestamp: ts,
    };
    this.timelineTimestamp = ts;
    this.liveAnnouncement = "";
  }

  private handleTimelineSeek(
    e: CustomEvent<{ timestamp: number; immediate?: boolean }>,
  ): void {
    const ts = e.detail.timestamp;
    const nowSec = Math.floor(Date.now() / 1000);
    const targets = this.vodTargetCameras;
    const leader = selectSyncLeaderCamera(
      targets,
      this.segmentsByCamera,
      ts,
      this.focusedCamera ?? this.selectedCamera,
    );
    const nextState = reduceSeek(this.syncPlayback, ts, nowSec, leader);
    this.syncPlayback = nextState;
    this.playbackEventsByCamera = {};
    this.timelineTimestamp = nextState.anchorTimestamp;
    this.isLive = false;
    this.liveAnnouncement = "";
  }

  private handlePlaybackTimeUpdate(
    e: CustomEvent<{ camera: string; timestamp: number }>,
  ): void {
    if (
      this.syncPlayback.mode !== "vod" ||
      this.syncPlayback.paused ||
      e.detail.camera !== this.syncPlayback.leaderCamera
    ) {
      return;
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (shouldAutoReturnToLive(e.detail.timestamp, nowSec)) {
      this.returnToLive();
      return;
    }
    this.syncPlayback = {
      ...this.syncPlayback,
      anchorTimestamp: e.detail.timestamp,
    };
    this.timelineTimestamp = e.detail.timestamp;
  }

  private handleTogglePause(e: CustomEvent<{ paused?: boolean }>): void {
    const nextPaused = e.detail?.paused ?? !this.syncPlayback.paused;
    if (this.syncPlayback.mode === "live") {
      const nowSec = Math.floor(Date.now() / 1000);
      const targetTs = Math.max(1, nowSec - 5);
      const leader = selectSyncLeaderCamera(
        this.vodTargetCameras,
        this.segmentsByCamera,
        targetTs,
        this.focusedCamera ?? this.selectedCamera,
      );
      const sought = reduceSeek(this.syncPlayback, targetTs, nowSec, leader);
      this.syncPlayback = { ...sought, paused: nextPaused };
      this.playbackEventsByCamera = {};
      this.timelineTimestamp = sought.anchorTimestamp;
      this.isLive = false;
      return;
    }
    this.syncPlayback = { ...this.syncPlayback, paused: nextPaused };
  }

  private handleRateChange(
    e: CustomEvent<{ playbackRate: PlaybackRateOption }>,
  ): void {
    this.syncPlayback = {
      ...this.syncPlayback,
      playbackRate: e.detail.playbackRate,
    };
  }

  private handleCouplingChange(e: CustomEvent<{ coupled: boolean }>): void {
    this.syncPlayback = {
      ...this.syncPlayback,
      coupled: e.detail.coupled,
    };
  }

  private stepTimeline(deltaSeconds: number): void {
    const nowSec = Math.floor(Date.now() / 1000);
    const base =
      this.syncPlayback.mode === "live"
        ? nowSec
        : this.syncPlayback.anchorTimestamp;
    const targetTs = Math.max(0, Math.min(nowSec, base + deltaSeconds));
    if (shouldAutoReturnToLive(targetTs, nowSec)) {
      this.returnToLive();
      return;
    }
    this.handleTimelineSeek(
      new CustomEvent("fs-seek", {
        detail: { timestamp: targetTs, immediate: true },
      }),
    );
  }

  private toggleSelectedCameraMute(): void {
    const targetName =
      this.focusedCamera ??
      this.selectedCamera ??
      this.visibleGridCameras[0]?.name ??
      null;
    if (!targetName) return;
    const tiles = Array.from(
      this.renderRoot.querySelectorAll("fs-camera-tile"),
    ) as Array<HTMLElement & { camera?: CameraMetadata | null; toggleMute?: () => boolean }>;
    const match = tiles.find((tile) => tile.camera?.name === targetName);
    if (match?.toggleMute) {
      const nextMuted = match.toggleMute();
      this.liveAnnouncement = nextMuted
        ? `${targetName} stummgeschaltet`
        : `${targetName} Ton aktiviert`;
    }
  }

  override render() {
    const unreviewedReviews = this.reviews.filter((r) => !r.has_been_reviewed);
    const storage = computeStorageStatus(this.stats?.storage);
    const offlineCount = this.cameras.filter(
      (c) => !c.enabled || c.camera_fps <= 0,
    ).length;

    return html`
      <div class="app-shell">
        <header class="topbar">
          <div class="brand">
            <button
              type="button"
              class="fs-btn fs-btn--subtle mobile-rail-toggle"
              aria-label="Kameras umschalten"
              aria-expanded=${this.railOpen ? "true" : "false"}
              @click=${() => {
                this.railOpen = !this.railOpen;
              }}
            >
              ☰ <span class="hide-sm">Kameras</span>
            </button>
            <span>FRIGATE<span class="hide-sm"> STATION</span></span>
          </div>

          <nav
            class="nav-tabs fs-segmented"
            role="toolbar"
            aria-label="Hauptnavigation"
            @keydown=${handleToolbarKeydown}
            @focusin=${handleToolbarFocusin}
          >
            <button
              type="button"
              class="fs-segmented__btn"
              aria-label="Monitor Center"
              tabindex="0"
              aria-pressed=${this.activeTab === "monitor" ? "true" : "false"}
              @click=${() => {
                this.activeTab = "monitor";
              }}
            >
              Monitor<span class="hide-sm"> Center</span>
            </button>
            <button
              type="button"
              class="fs-segmented__btn"
              tabindex="-1"
              aria-pressed=${this.activeTab === "events" ? "true" : "false"}
              @click=${() => {
                this.activeTab = "events";
              }}
            >
              Ereignisse &amp; Review (${unreviewedReviews.length})
            </button>
            <button
              type="button"
              class="fs-segmented__btn"
              aria-label="System & KI"
              tabindex="-1"
              aria-pressed=${this.activeTab === "system" ? "true" : "false"}
              @click=${() => {
                this.activeTab = "system";
              }}
            >
              System<span class="hide-sm"> &amp; KI</span>
              ${storage.level !== "ok" || offlineCount > 0 ? " (!)" : ""}
            </button>
          </nav>

          <div class="topbar-right">
            <span
              class="fs-pill ${Boolean(this.config?.mqtt_connected) && this.pushActive
                ? "fs-pill--live"
                : "fs-pill--detection"}"
              role="status"
            >
              ${Boolean(this.config?.mqtt_connected) && this.pushActive
                ? html`<span class="hide-sm">Push: </span>MQTT<span class="hide-sm"> Live</span>`
                : html`<span class="hide-sm">Fallback: </span>Poll<span class="hide-sm">ing (30s)</span>`}
            </span>
            <span class="fs-pill ${this.isLive ? "fs-pill--live" : "fs-pill--detection"}">
              <span class="fs-dot"></span>
              ${this.isLive ? "LIVE" : `PLAYBACK ${formatTime(this.timelineTimestamp)}`}
            </span>
            <button
              type="button"
              class="fs-btn fs-btn--subtle"
              aria-label="Aktualisieren"
              @click=${() => void this.loadAll()}
            >
              ↻ <span class="hide-sm">${this.loading ? "Lädt..." : "Aktualisieren"}</span>
            </button>
          </div>
        </header>

        ${!this.frigateOnline
          ? html`
              <div class="content-page">
                <div class="fs-banner" role="alert">
                  <span>Frigate-Server derzeit nicht erreichbar (Offline) — warte auf Reconnect...</span>
                </div>
              </div>
            `
          : nothing}

        ${this.errorMessage
          ? html`
              <div class="content-page">
                <div class="fs-banner" role="alert">
                  <span>${this.errorMessage}</span>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => {
                      this.errorMessage = null;
                    }}
                  >
                    Ausblenden
                  </button>
                </div>
              </div>
            `
          : nothing}

        ${this.activeTab === "monitor"
          ? this.renderMonitorWorkspace(unreviewedReviews, storage)
          : this.activeTab === "events"
            ? html`
                <main class="content-page">
                  <fs-event-explorer
                    .events=${this.events}
                    .reviews=${this.reviews}
                    .cameras=${this.cameras}
                    .labels=${this.config?.labels ?? []}
                    .zones=${this.config?.zones ?? []}
                    .isAdmin=${Boolean(this.hass?.user?.is_admin)}
                    .client=${this.client}
                    .semanticSearchEnabled=${Boolean(this.config?.semantic_search?.enabled)}
                    .diskPolicy=${this.effectiveDiskPolicy}
                    .retentionDays=${this.effectiveDiskPolicy.export_retention_days}
                    .initialTab=${this.eventsSubTab}
                    .exportVaultRefreshKey=${this.exportVaultRefreshKey}
                    @fs-play-in-monitor=${(e: CustomEvent<{ event: FrigateEvent }>) =>
                      this.playEventInTile(e.detail.event)}
                    @fs-retain-event=${this.handleRetainEvent}
                    @fs-delete-event=${this.handleDeleteEvent}
                    @fs-mark-reviewed=${(e: CustomEvent<{ reviewIds: string[] }>) =>
                      void this.handleMarkReviewed(e.detail.reviewIds)}
                  ></fs-event-explorer>
                </main>
              `
            : html`
                <main class="content-page">
                  <fs-system-status
                    .stats=${this.stats}
                    .cameras=${this.cameras}
                    .version=${this.config?.version ?? "unknown"}
                    .operationMode=${this.config?.operation_mode ?? "ui_bridge"}
                  ></fs-system-status>
                </main>
              `}
        ${this.renderExportDialog()}
      </div>
    `;
  }

  private get effectiveDiskPolicy(): DiskPolicyStatus {
    const cfg = this.config?.disk_policy;
    const minFree = cfg?.min_free_disk_percent ?? 5.0;
    const retention = cfg?.export_retention_days ?? 30;
    if (this.stats?.disk_policy) {
      return this.stats.disk_policy;
    }
    const storage = computeStorageStatus(this.stats?.storage);
    const minObserved =
      storage.criticalMount === null
        ? null
        : Math.max(0, Number((100 - storage.maxUsedPercent).toFixed(1)));
    const blocked = minObserved === null || minObserved < minFree;
    return {
      min_free_disk_percent: minFree,
      export_retention_days: retention,
      min_free_percent_observed: minObserved,
      critical_mount: storage.criticalMount,
      exports_blocked: blocked,
    };
  }

  private handleExportRangeRequest = (
    e: CustomEvent<{ camera: string; startTs: number; endTs: number }>,
  ): void => {
    const { camera, startTs, endTs } = e.detail;
    this.exportDialog = {
      camera,
      startTs,
      endTs,
      name: `${camera} ${formatTime(startTs)}`,
      source: "recordings",
      chapters: "recording_segments",
      submitting: false,
      error: null,
    };
  };

  private async submitExportDialog(event: Event): Promise<void> {
    event.preventDefault();
    const dlg = this.exportDialog;
    if (!dlg || !this.client || dlg.submitting) return;
    if (this.effectiveDiskPolicy.exports_blocked) {
      this.exportDialog = {
        ...dlg,
        error: "Export blockiert: Freier Speicher unter 5,0 % (Fail-Closed).",
      };
      return;
    }

    this.exportDialog = { ...dlg, submitting: true, error: null };
    try {
      await this.client.createExport({
        camera: dlg.camera,
        start_time: dlg.startTs,
        end_time: dlg.endTs,
        source: dlg.source,
        name: dlg.name.trim() || undefined,
        chapters: dlg.chapters,
      });
      this.exportDialog = null;
      this.exportVaultRefreshKey += 1;
      this.eventsSubTab = "exports";
      this.activeTab = "events";
      this.liveAnnouncement = `Export für ${dlg.camera} gestartet.`;
      const timeline = this.renderRoot.querySelector("fs-timeline-bar") as
        | { clearExportSelection?: () => void }
        | null;
      timeline?.clearExportSelection?.();
    } catch (err) {
      this.exportDialog = {
        ...dlg,
        submitting: false,
        error: err instanceof Error ? err.message : "Export fehlgeschlagen.",
      };
    }
  }

  private renderExportDialog() {
    const dlg = this.exportDialog;
    if (!dlg) return nothing;
    const policy = this.effectiveDiskPolicy;
    const durationSec = Math.max(1, Math.round(dlg.endTs - dlg.startTs));
    return html`
      <dialog class="export-modal" open aria-label="Clip exportieren">
        <form class="export-form" @submit=${(e: Event) => void this.submitExportDialog(e)}>
          <strong>Clip exportieren</strong>
          <div class="export-meta">
            <span>Kamera: <strong>${dlg.camera}</strong></span>
            <span>Zeitraum: ${formatTime(dlg.startTs)} – ${formatTime(dlg.endTs)} (${durationSec} s)</span>
          </div>

          ${policy.exports_blocked
            ? html`
                <div class="export-warning" role="alert">
                  Export blockiert durch Disk-Schutz-Policy:
                  ${policy.min_free_percent_observed !== null
                    ? `${policy.min_free_percent_observed.toFixed(1)} % frei (< ${policy.min_free_disk_percent.toFixed(1)} %)`
                    : "Keine Speicher-Metrik verfügbar (Fail-Closed)"}.
                </div>
              `
            : nothing}

          ${dlg.error
            ? html`<div class="export-warning" role="alert">${dlg.error}</div>`
            : nothing}

          <label class="export-field">
            <span>Export-Name</span>
            <input
              type="text"
              maxlength="80"
              .value=${dlg.name}
              @input=${(e: Event) => {
                if (!this.exportDialog) return;
                this.exportDialog = {
                  ...this.exportDialog,
                  name: (e.target as HTMLInputElement).value,
                };
              }}
            />
          </label>

          <label class="export-field">
            <span>Quelle</span>
            <select
              .value=${dlg.source}
              @change=${(e: Event) => {
                if (!this.exportDialog) return;
                this.exportDialog = {
                  ...this.exportDialog,
                  source: (e.target as HTMLSelectElement).value as
                    | "recordings"
                    | "preview",
                };
              }}
            >
              <option value="recordings">Recordings (Vollauflösung)</option>
              <option value="preview">Preview</option>
            </select>
          </label>

          <label class="export-field">
            <span>Kapitel</span>
            <select
              .value=${dlg.chapters}
              @change=${(e: Event) => {
                if (!this.exportDialog) return;
                this.exportDialog = {
                  ...this.exportDialog,
                  chapters: (e.target as HTMLSelectElement).value as
                    | "none"
                    | "recording_segments"
                    | "review_items",
                };
              }}
            >
              <option value="recording_segments">Aufnahme-Segmente</option>
              <option value="review_items">Review-Ereignisse</option>
              <option value="none">Keine</option>
            </select>
          </label>

          <div class="export-dialog-actions">
            <button
              type="button"
              class="fs-btn"
              ?disabled=${dlg.submitting}
              @click=${() => {
                this.exportDialog = null;
              }}
            >
              Abbrechen
            </button>
            <button
              type="submit"
              class="fs-btn fs-btn--primary"
              ?disabled=${dlg.submitting || policy.exports_blocked}
            >
              ${dlg.submitting ? "Starte Export…" : "Export starten"}
            </button>
          </div>
        </form>
      </dialog>
    `;
  }

  private renderMonitorWorkspace(
    unreviewedReviews: FrigateReview[],
    storage: ReturnType<typeof computeStorageStatus>,
  ) {
    const onlineCount = this.cameras.filter(
      (c) => c.enabled && c.camera_fps > 0,
    ).length;
    const gridClass = this.focusedCamera
      ? "grid-1x1"
      : this.layoutMode === "1x1"
        ? "grid-1x1"
        : this.layoutMode === "1+3"
          ? "grid-1plus3"
          : "grid-2x2";

    const baseDrawerEvents =
      this.drawerFilter === "alerts"
        ? this.events.filter((ev) => ev.label === "person")
        : this.events;
    const zoneFilter = this.selectedZoneFilter;
    const drawerEvents = zoneFilter
      ? baseDrawerEvents.filter(
          (ev) =>
            ev.camera === zoneFilter.camera &&
            ev.zones.includes(zoneFilter.zone),
        )
      : baseDrawerEvents;

    return html`
      <div
        class="workspace ${this.drawerOpen ? "" : "workspace--no-drawer"}"
        @fs-ptz-command=${this.handlePtzCommand}
        @fs-camera-toggle=${this.handleCameraToggle}
        @fs-zone-select=${this.handleZoneSelect}
        @fs-focus-camera=${(e: CustomEvent<{ camera: string }>) => {
          this.focusedCamera =
            this.focusedCamera === e.detail.camera ? null : e.detail.camera;
          this.selectedCamera = e.detail.camera;
          void this.loadSegmentsForVisibleCameras();
        }}
        @fs-playback-timeupdate=${this.handlePlaybackTimeUpdate}
        @fs-birdseye-mode=${(e: CustomEvent<{ mode: BirdseyeMode }>) =>
          void this.handleBirdseyeMode(e)}
        @fs-birdseye-toggle=${(e: CustomEvent<{ enabled: boolean }>) =>
          void this.handleBirdseyeToggle(e)}
        @fs-birdseye-refresh=${() => void this.loadBirdseyeStatus()}
        @fs-return-live=${(e: CustomEvent<{ camera?: string }>) =>
          this.returnToLive(e.detail?.camera)}
        @fs-open-recordings=${() => {
          this.activeTab = "events";
        }}
        @fs-open-diagnostics=${() => {
          this.activeTab = "system";
        }}
      >
        <aside
          class="rail ${this.railOpen ? "" : "rail--collapsed"}"
          aria-label="Kameraliste und Speicher"
        >
          <div class="section-title">
            <span>Kameras (${onlineCount}/${this.cameras.length})</span>
          </div>

          <input
            type="search"
            class="cam-search"
            aria-label="Kamera filtern"
            placeholder="Kamera suchen..."
            .value=${this.cameraSearch}
            @input=${(e: Event) => {
              this.cameraSearch = (e.target as HTMLInputElement).value;
            }}
          />

          <div class="cam-list">
            ${this.filteredRailCameras.map((cam) => {
              const online = cam.enabled && cam.camera_fps > 0;
              const isSelected =
                this.focusedCamera === cam.name ||
                (!this.focusedCamera && this.selectedCamera === cam.name);
              return html`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact cam-item"
                  aria-pressed=${isSelected ? "true" : "false"}
                  @click=${() => {
                    this.selectedCamera = cam.name;
                    if (this.layoutMode === "1x1" || this.focusedCamera) {
                      this.focusedCamera = cam.name;
                    }
                    void this.loadSegmentsForVisibleCameras();
                  }}
                >
                  <span>${online ? "●" : "○"} ${cam.name}</span>
                  <span>${online ? `${cam.camera_fps.toFixed(0)}fps` : "!"}</span>
                </button>
              `;
            })}
          </div>

          <div class="disk-box">
            <div class="section-title">
              <span>Speicher LXC</span>
              <span>${storage.maxUsedPercent}%</span>
            </div>
            <div class="disk-meter" role="progressbar" aria-label="Speicherauslastung" aria-valuenow=${storage.maxUsedPercent} aria-valuemin="0" aria-valuemax="100">
              <div
                class="disk-fill ${storage.level === "critical" ? "disk-fill--critical" : storage.level === "warning" ? "disk-fill--warning" : ""}"
                style=${`inline-size: ${Math.min(100, storage.maxUsedPercent)}%`}
              ></div>
            </div>
            <span>${storage.usedGiB} / ${storage.totalGiB} GiB</span>
          </div>
        </aside>

        <main class="stage">
          ${storage.level !== "ok"
            ? html`
                <div
                  class="fs-banner ${storage.level === "warning" ? "fs-banner--warning" : ""}"
                  role="alert"
                >
                  <span>
                    ⚠ Speicherwarnung: ${storage.maxUsedPercent}% belegt
                    (${storage.usedGiB} / ${storage.totalGiB} GiB)
                  </span>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => {
                      this.activeTab = "system";
                    }}
                  >
                    System-Diagnose
                  </button>
                </div>
              `
            : nothing}

          <div class="stage-toolbar">
            <div
              class="toolbar-group"
              role="toolbar"
              aria-label="Grid Layout"
              @keydown=${handleToolbarKeydown}
              @focusin=${handleToolbarFocusin}
            >
              ${this.focusedCamera
                ? html`
                    <button
                      type="button"
                      class="fs-btn fs-btn--compact fs-btn--primary"
                      tabindex="0"
                      @click=${() => {
                        this.focusedCamera = null;
                      }}
                    >
                      ← Zurück zum Grid
                    </button>
                  `
                : nothing}
              ${(["1x1", "2x2", "1+3", "birdseye"] as const).map(
                (mode, idx) => html`
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    tabindex=${!this.focusedCamera && idx === 0 ? "0" : "-1"}
                    aria-pressed=${!this.focusedCamera && this.layoutMode === mode
                      ? "true"
                      : "false"}
                    aria-keyshortcuts=${mode === "birdseye" ? "b" : nothing}
                    @click=${() => this.setLayoutMode(mode)}
                  >
                    ${mode === "birdseye" ? "Birdseye" : mode}
                  </button>
                `,
              )}
            </div>

            <div class="toolbar-group">
              ${this.layoutMode === "birdseye" &&
              this.syncPlayback.mode === "vod"
                ? html`
                    <span class="fs-pill fs-pill--vod" role="status">
                      VOD-Wiedergabe (Birdseye pausiert)
                    </span>
                  `
                : nothing}
              <button
                type="button"
                class="fs-btn fs-btn--compact"
                aria-pressed=${this.drawerOpen ? "true" : "false"}
                @click=${() => {
                  this.drawerOpen = !this.drawerOpen;
                }}
              >
                Ereignis-Leiste (${drawerEvents.length})
              </button>
            </div>
          </div>

          ${this.layoutMode === "birdseye" &&
          !this.focusedCamera &&
          this.syncPlayback.mode === "live"
            ? html`
                <fs-birdseye-view
                  .hass=${this.hass}
                  .birdseyeStatus=${this.birdseyeStatus}
                  .birdseyeConfig=${this.config?.birdseye ?? null}
                  .cameras=${this.cameras}
                  .events=${this.events}
                  .go2rtcStreams=${this.config?.go2rtc_streams ?? []}
                  .isAdmin=${Boolean(this.hass?.user?.is_admin)}
                ></fs-birdseye-view>
              `
            : html`
                <div class=${gridClass}>
                  ${this.visibleGridCameras.map((cam) => {
                    const isCoupledTarget =
                      this.syncPlayback.mode === "vod" &&
                      (this.syncPlayback.coupled ||
                        cam.name ===
                          (this.focusedCamera ??
                            this.selectedCamera ??
                            this.visibleGridCameras[0]?.name));
                    const tileMode = this.playbackEventsByCamera[cam.name]
                      ? "clip"
                      : isCoupledTarget
                        ? "vod"
                        : "live";
                    const hasSeg = hasSegmentAt(
                      this.segmentsByCamera[cam.name],
                      this.syncPlayback.anchorTimestamp,
                    );
                    return html`
                      <fs-camera-tile
                        .hass=${this.hass}
                        .camera=${cam}
                        .go2rtcStreams=${this.config?.go2rtc_streams ?? []}
                        .focused=${this.focusedCamera === cam.name}
                        .playbackEvent=${this.playbackEventsByCamera[cam.name] ?? null}
                        .playbackMode=${tileMode}
                        .vodTimestamp=${this.syncPlayback.anchorTimestamp}
                        .vodPaused=${this.syncPlayback.paused}
                        .vodPlaybackRate=${this.syncPlayback.playbackRate}
                        .vodSeekSeq=${this.syncPlayback.seekSeq}
                        .isSyncLeader=${this.syncPlayback.leaderCamera === cam.name}
                        .hasRecordingAtTimestamp=${hasSeg}
                        .selectedZone=${this.selectedZoneFilter?.camera === cam.name
                          ? this.selectedZoneFilter.zone
                          : null}
                        .highlightedZones=${this.highlightedZonesByCamera[cam.name] ?? []}
                        .aiBadges=${this.aiBadgesByCamera[cam.name] ?? []}
                        .liveState=${this.liveCameraStatus[cam.name] ?? null}
                      ></fs-camera-tile>
                    `;
                  })}
                </div>
              `}

          <fs-timeline-bar
            .segments=${this.segments}
            .segmentsByCamera=${this.segmentsByCamera}
            .cameras=${this.visibleGridCameras.map((c) => c.name)}
            .events=${this.events}
            .currentTimestamp=${this.syncPlayback.anchorTimestamp}
            .windowStart=${this.syncPlayback.windowStart}
            .windowEnd=${this.syncPlayback.windowEnd}
            .isLive=${this.isLive}
            .paused=${this.syncPlayback.paused}
            .playbackRate=${this.syncPlayback.playbackRate}
            .coupled=${this.syncPlayback.coupled}
            .zoomMinutes=${this.zoomMinutes}
            .cameraName=${this.focusedCamera ?? this.selectedCamera ?? ""}
            .exportsBlocked=${this.effectiveDiskPolicy.exports_blocked}
            .diskPolicyMessage=${this.effectiveDiskPolicy.exports_blocked
              ? `Export blockiert: Speicher unter ${this.effectiveDiskPolicy.min_free_disk_percent.toFixed(1)} % frei`
              : ""}
            @fs-scrub-preview=${this.handleScrubPreview}
            @fs-seek=${this.handleTimelineSeek}
            @fs-return-live=${() => this.returnToLive()}
            @fs-toggle-pause=${this.handleTogglePause}
            @fs-rate-change=${this.handleRateChange}
            @fs-coupling-change=${this.handleCouplingChange}
            @fs-export-range-request=${this.handleExportRangeRequest}
            @fs-zoom-change=${(e: CustomEvent<{ zoomMinutes: ZoomWindowMinutes }>) => {
              this.zoomMinutes = e.detail.zoomMinutes;
              if (this.syncPlayback.mode === "live") {
                const nowSec = Math.floor(Date.now() / 1000);
                const span = ZOOM_WINDOWS_SEC[this.zoomMinutes] ?? 3600;
                this.syncPlayback = {
                  ...this.syncPlayback,
                  windowStart: Math.max(0, nowSec - span),
                  windowEnd: nowSec,
                };
              }
              void this.loadSegmentsForVisibleCameras();
            }}
          ></fs-timeline-bar>
          <span class="sr-only" aria-live="polite">${this.liveAnnouncement}</span>
        </main>

        ${this.drawerOpen
          ? html`
              <aside class="drawer" aria-label="Live Alarme und Ereignisse">
                <div class="section-title">
                  <span>Live Ereignisse</span>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    aria-label="Ereignis-Leiste schließen"
                    @click=${() => {
                      this.drawerOpen = false;
                    }}
                  >
                    ✕
                  </button>
                </div>

                <div class="toolbar-group">
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    aria-pressed=${this.drawerFilter === "all" ? "true" : "false"}
                    @click=${() => {
                      this.drawerFilter = "all";
                    }}
                  >
                    Alle
                  </button>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    aria-pressed=${this.drawerFilter === "alerts" ? "true" : "false"}
                    @click=${() => {
                      this.drawerFilter = "alerts";
                    }}
                  >
                    Alerts
                  </button>
                  ${zoneFilter
                    ? html`
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact fs-btn--primary"
                          aria-label="Zonenfilter zurücksetzen"
                          @click=${() => {
                            this.selectedZoneFilter = null;
                          }}
                        >
                          Zone: ${zoneFilter.zone} ✕
                        </button>
                      `
                    : nothing}
                </div>

                <div class="drawer-list">
                  ${drawerEvents.slice(0, 12).map((ev) => {
                    const thumb =
                      isSafeMediaUrl(ev.thumbnail_url) ??
                      isSafeMediaUrl(ev.snapshot_url);
                    const score = formatScorePercent(ev.top_score || ev.score);
                    return html`
                      <article class="drawer-item">
                        <div class="drawer-item-row">
                          ${thumb
                            ? html`
                                <img
                                  class="drawer-thumb"
                                  src=${thumb}
                                  alt=${`${ev.label} ${ev.camera}`}
                                />
                              `
                            : nothing}
                          <div class="drawer-meta">
                            <strong>${ev.camera} · ${formatTime(ev.start_time)}</strong>
                            <span>
                              ${ev.sub_label ?? ev.label}
                              ${score ? ` (${score})` : ""}
                            </span>
                            ${ev.sub_label
                              ? html`<span class="fs-pill fs-pill--audio">${ev.sub_label}</span>`
                              : nothing}
                            ${ev.zones.length > 0
                              ? html`<span class="fs-pill fs-pill--detection">📍 ${ev.zones.join(" → ")}</span>`
                              : nothing}
                          </div>
                        </div>
                        <div class="drawer-actions">
                          <button
                            type="button"
                            class="fs-btn fs-btn--compact fs-btn--primary"
                            @click=${() => this.playEventInTile(ev)}
                          >
                            ▶ Im Player
                          </button>
                          <button
                            type="button"
                            class="fs-btn fs-btn--compact"
                            @click=${() => {
                              this.activeTab = "events";
                            }}
                          >
                            Details
                          </button>
                        </div>
                      </article>
                    `;
                  })}
                </div>

                ${unreviewedReviews.length > 0
                  ? html`
                      <button
                        type="button"
                        class="fs-btn fs-btn--primary"
                        @click=${() =>
                          void this.handleMarkReviewed(
                            unreviewedReviews.map((r) => r.id),
                          )}
                      >
                        ✓ Alle ${unreviewedReviews.length} als geprüft markieren
                      </button>
                    `
                  : nothing}
              </aside>
            `
          : nothing}
      </div>
    `;
  }
}

if (!customElements.get("frigate-station-panel")) {
  customElements.define("frigate-station-panel", FrigateStationPanel);
}
