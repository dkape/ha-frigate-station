import type { PlaybackRateOption, StreamUrlsResponse } from "../types.js";
import { BackoffScheduler } from "./backoff.js";
import {
  createInitialPlayerState,
  getNextFallbackTransport,
  reducePlayerState,
  selectStreamName,
  type PlayerFsmEvent,
} from "./state-machine.js";
import {
  DEFAULT_TRANSPORT_TIMINGS,
  type MediaTransport,
  type TransportTimingConfig,
} from "./transports/base.js";
import { HlsTransport } from "./transports/hls-transport.js";
import { getMseConstructor, MseTransport } from "./transports/mse-transport.js";
import { SnapshotTransport } from "./transports/snapshot-transport.js";
import {
  VodHlsTransport,
  type VodHlsTransportLike,
} from "./transports/vod-hls-transport.js";
import { WebRtcTransport } from "./transports/webrtc-transport.js";
import { TwoWayAudioSession } from "./two-way-audio.js";
import {
  FALLBACK_ORDER,
  type PlayerDataSource,
  type PlayerState,
  type TransportKind,
  type VodStartOptions,
} from "./types.js";

export interface PlayerStartOptions {
  cameraName: string;
  enabled: boolean;
  cameraFps: number;
  recordEnabled: boolean;
  fallbackSnapshotUrl?: string | null;
  go2rtcStreams?: readonly string[];
  focused?: boolean;
  bbox?: boolean;
  zones?: boolean;
  hasPlaybackEvent?: boolean;
}

export interface AdaptivePlayerEngineOptions {
  dataSource: PlayerDataSource;
  transportFactory?: (kind: TransportKind) => MediaTransport;
  vodTransportFactory?: () => VodHlsTransportLike;
  allowedTransports?: readonly TransportKind[];
  onVodTimeUpdate?: (unixTimestamp: number) => void;
  timings?: Partial<TransportTimingConfig>;
  backoffOptions?: { rng?: () => number; baseMs?: number; capMs?: number };
  mseSupportDetector?: () => boolean;
  autoUpgradeIntervalMs?: number;
  hiddenGraceMs?: number;
  stableResetMs?: number;
}

function defaultTransportFactory(kind: TransportKind): MediaTransport {
  switch (kind) {
    case "webrtc":
      return new WebRtcTransport();
    case "mse":
      return new MseTransport();
    case "hls":
      return new HlsTransport();
    case "snapshot":
      return new SnapshotTransport();
  }
}

/**
 * Framework-agnostic adaptive live video player engine.
 * Implements WebRTC -> MSE -> HLS -> Snapshot cascade, truncated exponential backoff,
 * visibility/viewport pausing, auto-upgrade probing, and deterministic disposal.
 */
export class AdaptivePlayerEngine {
  private state: PlayerState = createInitialPlayerState();
  private readonly listeners = new Set<(state: PlayerState) => void>();
  private readonly dataSource: PlayerDataSource;
  private readonly transportFactory: (kind: TransportKind) => MediaTransport;
  private readonly vodTransportFactory: () => VodHlsTransportLike;
  private readonly allowedTransports: readonly TransportKind[];
  private readonly onVodTimeUpdate?: (unixTimestamp: number) => void;
  private readonly timings: TransportTimingConfig;
  private readonly backoff: BackoffScheduler;
  private readonly mseSupportDetector: () => boolean;
  private readonly autoUpgradeIntervalMs: number;
  private readonly hiddenGraceMs: number;
  private readonly stableResetMs: number;
  private readonly twoWayAudio: TwoWayAudioSession;

  private startOpts: PlayerStartOptions | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private activeTransport: MediaTransport | null = null;
  private vodTransport: VodHlsTransportLike | null = null;
  private vodOpts: VodStartOptions | null = null;
  private cachedStreamUrls: StreamUrlsResponse | null = null;
  private runToken = 0;
  private visible = true;
  private inViewport = true;
  private forceSnapshotOffline = false;
  private hiddenGraceTimer: ReturnType<typeof setTimeout> | null = null;
  private stableResetTimer: ReturnType<typeof setTimeout> | null = null;
  private autoUpgradeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(opts: AdaptivePlayerEngineOptions) {
    this.dataSource = opts.dataSource;
    this.transportFactory = opts.transportFactory ?? defaultTransportFactory;
    this.vodTransportFactory =
      opts.vodTransportFactory ?? (() => new VodHlsTransport());
    this.allowedTransports =
      opts.allowedTransports && opts.allowedTransports.length > 0
        ? opts.allowedTransports
        : FALLBACK_ORDER;
    this.onVodTimeUpdate = opts.onVodTimeUpdate;
    this.timings = { ...DEFAULT_TRANSPORT_TIMINGS, ...opts.timings };
    this.backoff = new BackoffScheduler(opts.backoffOptions);
    this.mseSupportDetector =
      opts.mseSupportDetector ?? (() => getMseConstructor() !== null);
    this.autoUpgradeIntervalMs = opts.autoUpgradeIntervalMs ?? 60_000;
    this.hiddenGraceMs = opts.hiddenGraceMs ?? 5_000;
    this.stableResetMs = opts.stableResetMs ?? 5_000;
    this.twoWayAudio = new TwoWayAudioSession({
      supported: false,
      binder: async (track) => {
        if (this.activeTransport?.attachPttTrack) {
          await this.activeTransport.attachPttTrack(track);
        }
      },
      ensureWebRtc: () => this.ensureWebRtcActive(),
      onStateChange: (audioState) => {
        this.dispatch({
          type: "SET_PTT",
          pttState: audioState.pttState,
          pttError: audioState.error,
        });
      },
    });
  }

  getState(): PlayerState {
    return this.state;
  }

  getTwoWayAudioSession(): TwoWayAudioSession {
    return this.twoWayAudio;
  }

  subscribe(listener: (state: PlayerState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  attachVideoElement(videoEl: HTMLVideoElement | null): void {
    this.videoEl = videoEl;
    if (videoEl) {
      videoEl.muted = this.state.muted;
    }
  }

  start(opts: PlayerStartOptions): void {
    if (this.state.phase === "disposed") return;

    const prev = this.startOpts;
    this.startOpts = { ...opts };

    if (opts.hasPlaybackEvent) {
      this.stopVodTransport();
      this.stopTransportAndTimers();
      this.dispatch({ type: "PLAYBACK_CLIP" });
      return;
    }

    if (this.state.phase === "playback_vod" && prev?.cameraName === opts.cameraName) {
      return;
    }

    const isCameraOffline = !opts.enabled || opts.cameraFps <= 0;
    if (isCameraOffline && !this.forceSnapshotOffline) {
      this.stopTransportAndTimers();
      this.dispatch({
        type: "OFFLINE",
        errorCode: opts.enabled ? "CAMERA_NO_FPS" : "CAMERA_DISABLED",
        errorMessage: opts.enabled
          ? "0.0 FPS (Timeout)"
          : "Kamera deaktiviert",
      });
      return;
    }

    if (!this.visible || !this.inViewport) {
      this.stopTransportAndTimers();
      this.dispatch({ type: "PAUSED_HIDDEN" });
      return;
    }

    const nextStream = selectStreamName(
      opts.cameraName,
      opts.go2rtcStreams ?? [],
      Boolean(opts.focused),
    );
    const sameCameraAndStream =
      prev?.cameraName === opts.cameraName &&
      this.state.metrics.activeStreamName === nextStream;
    const isActivePhase =
      this.state.phase === "connecting" ||
      this.state.phase === "playing" ||
      this.state.phase === "degraded_snapshot";

    if (sameCameraAndStream && isActivePhase) {
      return;
    }

    this.cachedStreamUrls = null;
    const primary = this.allowedTransports[0] ?? "webrtc";
    if (isCameraOffline && this.forceSnapshotOffline && this.allowedTransports.includes("snapshot")) {
      void this.connectTransport("snapshot", true);
      return;
    }
    void this.connectTransport(primary, true);
  }

  reconnect(resetToPrimary = true): void {
    if (this.state.phase === "disposed" || !this.startOpts) return;
    this.forceSnapshotOffline = false;
    this.backoff.reset();
    const primary = this.allowedTransports[0] ?? "webrtc";
    if (resetToPrimary) {
      this.cachedStreamUrls = null;
      this.dispatch({ type: "RESET_ATTEMPTS" });
      void this.connectTransport(primary, true);
      return;
    }
    void this.connectTransport(primary, false);
  }

  setMuted(muted: boolean): void {
    if (this.state.phase === "disposed") return;
    this.dispatch({ type: "SET_MUTED", muted });
    if (this.videoEl) {
      this.videoEl.muted = muted;
    }
    this.activeTransport?.setMuted?.(muted);
    this.vodTransport?.setMuted(muted);
  }

  startVod(opts: VodStartOptions): void {
    if (this.state.phase === "disposed") return;
    this.stopTransportAndTimers();
    this.vodOpts = { ...opts };

    if (!opts.recordEnabled || !opts.hasRecording) {
      this.stopVodTransport();
      this.dispatch({
        type: "VOD_STATE_CHANGED",
        vodStatus: "gap",
        paused: opts.paused,
        playbackRate: opts.playbackRate,
        vodGapReason: opts.recordEnabled
          ? "Keine Aufnahme für diesen Zeitpunkt"
          : "Aufnahmen deaktiviert",
      });
      return;
    }

    const token = ++this.runToken;
    if (!this.vodTransport) {
      this.vodTransport = this.vodTransportFactory();
    }

    void this.vodTransport.startVod({
      cameraName: opts.cameraName,
      videoEl: this.videoEl,
      dataSource: this.dataSource,
      timestamp: opts.timestamp,
      paused: opts.paused,
      playbackRate: opts.playbackRate,
      muted: this.state.muted,
      callbacks: {
        onLoading: (window) => {
          if (this.isStale(token)) return;
          this.dispatch({
            type: "VOD_LOADING",
            cameraName: opts.cameraName,
            window,
            paused: this.vodOpts?.paused ?? opts.paused,
            playbackRate: this.vodOpts?.playbackRate ?? opts.playbackRate,
          });
        },
        onReady: (info) => {
          if (this.isStale(token)) return;
          this.dispatch({
            type: "VOD_READY",
            window: info.window,
            paused: this.vodOpts?.paused ?? info.paused,
            playbackRate: this.vodOpts?.playbackRate ?? info.playbackRate,
            tokenExpiresAtMs: info.tokenExpiresAtMs,
          });
        },
        onTimeUpdate: (unixTimestamp) => {
          if (this.isStale(token)) return;
          this.onVodTimeUpdate?.(unixTimestamp);
        },
        onStatusChange: (vodStatus, reason) => {
          if (this.isStale(token)) return;
          this.dispatch({
            type: "VOD_STATE_CHANGED",
            vodStatus,
            vodGapReason: reason ?? null,
          });
        },
        onError: (code, message) => {
          if (this.isStale(token)) return;
          this.dispatch({
            type: "VOD_STATE_CHANGED",
            vodStatus: "error",
            errorCode: code,
            errorMessage: message,
          });
        },
        onTokenRefreshed: (tokenExpiresAtMs) => {
          if (this.isStale(token)) return;
          this.dispatch({ type: "TOKEN_REFRESHED", tokenExpiresAtMs });
        },
      },
    });
  }

  seekVod(
    timestamp: number,
    hasRecording: boolean,
    recordEnabled: boolean,
  ): void {
    if (this.state.phase === "disposed") return;
    const cameraName = this.vodOpts?.cameraName ?? this.startOpts?.cameraName;
    if (!cameraName) return;

    if (!recordEnabled || !hasRecording) {
      this.stopVodTransport();
      this.dispatch({
        type: "VOD_STATE_CHANGED",
        vodStatus: "gap",
        vodGapReason: recordEnabled
          ? "Keine Aufnahme für diesen Zeitpunkt"
          : "Aufnahmen deaktiviert",
      });
      return;
    }

    if (!this.vodTransport || this.state.vodStatus === "gap" || this.state.vodStatus === "error") {
      this.startVod({
        cameraName,
        timestamp,
        paused: this.vodOpts?.paused ?? this.state.vodPaused,
        playbackRate: this.vodOpts?.playbackRate ?? this.state.vodPlaybackRate,
        hasRecording,
        recordEnabled,
      });
      return;
    }

    if (this.vodOpts) {
      this.vodOpts = { ...this.vodOpts, timestamp, hasRecording, recordEnabled };
    }
    void this.vodTransport.seekTo(timestamp);
  }

  setVodPaused(paused: boolean): void {
    if (this.state.phase === "disposed") return;
    if (this.vodOpts) {
      this.vodOpts = { ...this.vodOpts, paused };
    }
    this.vodTransport?.setPaused(paused);
    if (this.state.phase === "playback_vod") {
      this.dispatch({
        type: "VOD_STATE_CHANGED",
        vodStatus:
          this.state.vodStatus === "gap" || this.state.vodStatus === "error"
            ? this.state.vodStatus
            : paused
              ? "paused"
              : "playing",
        paused,
      });
    }
  }

  setVodPlaybackRate(rate: PlaybackRateOption): void {
    if (this.state.phase === "disposed") return;
    if (this.vodOpts) {
      this.vodOpts = { ...this.vodOpts, playbackRate: rate };
    }
    this.vodTransport?.setPlaybackRate(rate);
    if (this.state.phase === "playback_vod") {
      this.dispatch({
        type: "VOD_STATE_CHANGED",
        vodStatus: this.state.vodStatus,
        playbackRate: rate,
      });
    }
  }

  syncVodClock(masterTimestamp: number, baseRate: PlaybackRateOption): void {
    if (this.state.phase !== "playback_vod") return;
    this.vodTransport?.syncClock(masterTimestamp, baseRate);
  }

  exitVodToLive(): void {
    if (this.state.phase === "disposed") return;
    this.stopVodTransport();
    this.vodOpts = null;
    if (this.videoEl) {
      this.videoEl.playbackRate = 1;
    }
    this.cachedStreamUrls = null;
    this.backoff.reset();
    this.dispatch({ type: "RESET_ATTEMPTS" });
    if (this.startOpts) {
      const opts = { ...this.startOpts, hasPlaybackEvent: false };
      this.startOpts = opts;
      const isCameraOffline = !opts.enabled || opts.cameraFps <= 0;
      if (isCameraOffline && !this.forceSnapshotOffline) {
        this.dispatch({
          type: "OFFLINE",
          errorCode: opts.enabled ? "CAMERA_NO_FPS" : "CAMERA_DISABLED",
          errorMessage: opts.enabled ? "0.0 FPS (Timeout)" : "Kamera deaktiviert",
        });
        return;
      }
      const primary = this.allowedTransports[0] ?? "webrtc";
      void this.connectTransport(primary, true);
    }
  }

  setVisibility(visible: boolean): void {
    if (this.state.phase === "disposed") return;
    this.visible = visible;
    this.evaluateLifecyclePause();
  }

  setInViewport(inViewport: boolean): void {
    if (this.state.phase === "disposed") return;
    this.inViewport = inViewport;
    this.evaluateLifecyclePause();
  }

  setPlaybackEvent(active: boolean): void {
    if (this.state.phase === "disposed" || !this.startOpts) return;
    this.start({ ...this.startOpts, hasPlaybackEvent: active });
  }

  startPtt(): Promise<boolean> {
    if (this.state.phase === "disposed") return Promise.resolve(false);
    return this.twoWayAudio.start();
  }

  stopPtt(): Promise<void> {
    return this.twoWayAudio.stop();
  }

  togglePtt(): Promise<boolean> {
    if (this.state.phase === "disposed") return Promise.resolve(false);
    return this.twoWayAudio.toggle();
  }

  forceOfflineSnapshot(): void {
    if (this.state.phase === "disposed" || !this.startOpts) return;
    this.forceSnapshotOffline = true;
    this.dispatch({ type: "RESET_ATTEMPTS" });
    void this.connectTransport("snapshot", true);
  }

  updateCameraHealth(
    enabled: boolean,
    cameraFps: number,
    recordEnabled: boolean,
  ): void {
    if (this.state.phase === "disposed" || !this.startOpts) return;
    const wasOffline = this.state.phase === "offline";
    this.startOpts = {
      ...this.startOpts,
      enabled,
      cameraFps,
      recordEnabled,
    };
    if (!enabled || cameraFps <= 0) {
      if (!this.forceSnapshotOffline) {
        this.stopTransportAndTimers();
        this.dispatch({
          type: "OFFLINE",
          errorCode: enabled ? "CAMERA_NO_FPS" : "CAMERA_DISABLED",
          errorMessage: enabled ? "0.0 FPS (Timeout)" : "Kamera deaktiviert",
        });
      }
      return;
    }
    if (wasOffline && this.state.phase !== "playback_vod") {
      this.forceSnapshotOffline = false;
      this.backoff.reset();
      void this.connectTransport(this.allowedTransports[0] ?? "webrtc", true);
    }
  }

  onNetworkOnline(): void {
    if (this.state.phase === "disposed") return;
    this.backoff.reset();
    if (
      this.state.phase === "reconnecting" ||
      this.state.phase === "degraded_snapshot" ||
      this.state.phase === "offline"
    ) {
      this.reconnect(true);
    }
  }

  dispose(): void {
    if (this.state.phase === "disposed") return;
    this.runToken += 1;
    this.clearLifecycleTimers();
    this.backoff.cancel();
    this.stopVodTransport();
    this.stopActiveTransport();
    this.twoWayAudio.dispose();
    this.dispatch({ type: "DISPOSE" });
    this.listeners.clear();
  }

  private evaluateLifecyclePause(): void {
    if (this.hiddenGraceTimer !== null) {
      clearTimeout(this.hiddenGraceTimer);
      this.hiddenGraceTimer = null;
    }

    const shouldPlay = this.visible && this.inViewport;
    if (!shouldPlay) {
      if (this.state.phase === "paused_hidden" || this.state.phase === "offline") {
        return;
      }
      this.hiddenGraceTimer = setTimeout(() => {
        this.hiddenGraceTimer = null;
        if (!this.visible || !this.inViewport) {
          this.stopTransportAndTimers();
          this.dispatch({ type: "PAUSED_HIDDEN" });
        }
      }, this.hiddenGraceMs);
      return;
    }

    if (this.state.phase === "paused_hidden" && this.startOpts) {
      this.start(this.startOpts);
    }
  }

  private async connectTransport(
    kind: TransportKind,
    resetAttempts: boolean,
  ): Promise<void> {
    if (this.state.phase === "disposed" || !this.startOpts) return;

    const token = ++this.runToken;
    this.stopVodTransport();
    this.stopActiveTransport();
    this.clearStableAndUpgradeTimers();

    if (resetAttempts) {
      this.dispatch({ type: "RESET_ATTEMPTS" });
    }

    const opts = this.startOpts;
    const streamName = selectStreamName(
      opts.cameraName,
      opts.go2rtcStreams ?? [],
      Boolean(opts.focused),
    );
    this.dispatch({ type: "CONNECTING", transport: kind, streamName });
    this.twoWayAudio.setTransportKind(kind);

    if (!this.cachedStreamUrls && kind !== "hls") {
      try {
        const urls = await this.dataSource.getStreamUrls(streamName, opts.cameraName);
        if (this.isStale(token)) {
          return;
        }
        this.cachedStreamUrls = urls;
        if (urls.capabilities) {
          this.twoWayAudio.setSupported(Boolean(urls.capabilities.two_way_audio));
          this.dispatch({
            type: "CAPABILITIES_UPDATED",
            hasAudioTrack: urls.capabilities.audio,
            twoWayAudioSupported: urls.capabilities.two_way_audio,
            audioCodec: urls.capabilities.audio_codec,
            tokenExpiresAtMs: urls.expires_at ? urls.expires_at * 1000 : null,
          });
        }
      } catch {
        // Proceed with cached/fallback URLs so snapshot fallback still works
        if (this.isStale(token)) {
          return;
        }
      }
    }

    const attemptStartMs = Date.now();
    const transport = this.transportFactory(kind);
    this.activeTransport = transport;

    try {
      await transport.start({
        cameraName: opts.cameraName,
        streamName,
        videoEl: this.videoEl,
        dataSource: this.dataSource,
        streamUrls: this.cachedStreamUrls,
        fallbackSnapshotUrl: opts.fallbackSnapshotUrl ?? null,
        muted: this.state.muted,
        focused: Boolean(opts.focused),
        bbox: Boolean(opts.bbox ?? true),
        zones: Boolean(opts.zones ?? false),
        recordEnabled: opts.recordEnabled,
        timings: this.timings,
        callbacks: {
          onFirstFrame: (info) => {
            if (this.isStale(token)) return;
            const firstFrameMs = Math.max(0, Date.now() - attemptStartMs);
            this.twoWayAudio.setTransportKind(kind);
            if (info.twoWayAudioSupported !== undefined) {
              this.twoWayAudio.setSupported(info.twoWayAudioSupported);
            }
            this.dispatch({
              type: "FIRST_FRAME",
              transport: kind,
              firstFrameMs,
              hasAudioTrack: info.hasAudioTrack,
              twoWayAudioSupported: info.twoWayAudioSupported,
              audioCodec: info.audioCodec,
              tokenExpiresAtMs: info.tokenExpiresAtMs,
            });
            this.scheduleStableReset();
            if ((kind === "hls" || kind === "snapshot") && opts.focused) {
              this.scheduleAutoUpgrade();
            }
          },
          onSnapshotFrame: (src, tokenExpiresAtMs) => {
            if (this.isStale(token)) return;
            this.dispatch({
              type: "SNAPSHOT_FRAME",
              src,
              tokenExpiresAtMs,
            });
          },
          onError: (code, message) => {
            if (this.isStale(token)) return;
            this.handleTransportError(kind, code, message);
          },
          onDisconnected: (reason) => {
            if (this.isStale(token)) return;
            this.handleTransportDisconnect(reason);
          },
          onTokenRefreshed: (urls) => {
            if (this.isStale(token)) return;
            this.cachedStreamUrls = urls;
            this.dispatch({
              type: "TOKEN_REFRESHED",
              tokenExpiresAtMs: urls.expires_at ? urls.expires_at * 1000 : null,
            });
          },
        },
      });
    } catch (err) {
      if (this.isStale(token)) return;
      this.handleTransportError(
        kind,
        "TRANSPORT_EXCEPTION",
        err instanceof Error ? err.message : "Transport Startfehler.",
      );
    }
  }

  private isStale(token: number): boolean {
    return token !== this.runToken || this.state.phase === "disposed";
  }

  private handleTransportError(
    failedKind: TransportKind,
    code: string,
    message: string,
  ): void {
    this.stopActiveTransport();
    this.clearStableAndUpgradeTimers();

    const opts = this.startOpts;
    if (!opts) return;

    const nextTransport = getNextFallbackTransport(failedKind, {
      mseSupported: this.mseSupportDetector(),
      recordEnabled: opts.recordEnabled,
      attempted: this.state.attemptedTransports,
      allowedTransports: this.allowedTransports,
    });

    if (nextTransport !== null) {
      void this.connectTransport(nextTransport, false);
      return;
    }

    if (failedKind === "snapshot" || this.forceSnapshotOffline) {
      this.dispatch({
        type: "OFFLINE",
        errorCode: code,
        errorMessage: message,
      });
      return;
    }

    this.scheduleBackoffReconnect(code, message);
  }

  private handleTransportDisconnect(reason: string): void {
    this.stopActiveTransport();
    this.clearStableAndUpgradeTimers();
    this.scheduleBackoffReconnect("STREAM_DISCONNECTED", reason);
  }

  private scheduleBackoffReconnect(code: string, message: string): void {
    const { attempt, delayMs } = this.backoff.schedule(() => {
      if (this.state.phase === "disposed" || !this.startOpts) return;
      if (!this.visible || !this.inViewport) {
        this.dispatch({ type: "PAUSED_HIDDEN" });
        return;
      }
      this.cachedStreamUrls = null;
      this.dispatch({ type: "RESET_ATTEMPTS" });
      void this.connectTransport(this.allowedTransports[0] ?? "webrtc", false);
    });

    this.dispatch({
      type: "RECONNECTING",
      errorCode: code,
      errorMessage: message,
      attempt,
      delayMs,
      nowMs: Date.now(),
    });
  }

  private scheduleStableReset(): void {
    if (this.stableResetTimer !== null) {
      clearTimeout(this.stableResetTimer);
    }
    this.stableResetTimer = setTimeout(() => {
      this.stableResetTimer = null;
      this.backoff.reset();
    }, this.stableResetMs);
  }

  private scheduleAutoUpgrade(): void {
    if (this.autoUpgradeTimer !== null) {
      clearTimeout(this.autoUpgradeTimer);
    }
    this.autoUpgradeTimer = setTimeout(() => {
      this.autoUpgradeTimer = null;
      if (
        this.state.phase === "disposed" ||
        !this.startOpts?.focused ||
        !this.visible ||
        !this.inViewport ||
        this.forceSnapshotOffline
      ) {
        return;
      }
      if (
        this.state.activeTransport === "hls" ||
        this.state.activeTransport === "snapshot"
      ) {
        this.cachedStreamUrls = null;
        void this.connectTransport(this.allowedTransports[0] ?? "webrtc", true);
      }
    }, this.autoUpgradeIntervalMs);
  }

  private async ensureWebRtcActive(): Promise<boolean> {
    if (this.state.phase === "disposed" || !this.startOpts) {
      return false;
    }
    if (
      this.state.activeTransport === "webrtc" &&
      this.state.phase === "playing"
    ) {
      return true;
    }
    if (!this.visible || !this.inViewport) {
      return false;
    }

    this.cachedStreamUrls = null;
    void this.connectTransport("webrtc", false);

    return new Promise<boolean>((resolve) => {
      let settled = false;
      const timeoutMs = Math.min(this.timings.firstFrameTimeoutMs, 3000);
      const cleanup = (result: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        unsub();
        resolve(result);
      };

      const unsub = this.subscribe((next) => {
        if (next.activeTransport === "webrtc" && next.phase === "playing") {
          cleanup(true);
        } else if (
          next.phase === "offline" ||
          next.phase === "disposed" ||
          next.phase === "paused_hidden" ||
          (next.activeTransport !== null && next.activeTransport !== "webrtc")
        ) {
          cleanup(false);
        }
      });

      const timer = setTimeout(() => cleanup(false), timeoutMs);
    });
  }

  private stopVodTransport(): void {
    if (this.vodTransport) {
      try {
        this.vodTransport.stop();
      } catch {
        // Ignore cleanup errors
      }
      this.vodTransport = null;
    }
  }

  private stopActiveTransport(): void {
    this.twoWayAudio.setTransportKind(null);
    if (this.activeTransport) {
      try {
        this.activeTransport.stop();
      } catch {
        // Ignore cleanup errors
      }
      this.activeTransport = null;
    }
  }

  private stopTransportAndTimers(): void {
    this.runToken += 1;
    this.clearStableAndUpgradeTimers();
    this.backoff.cancel();
    this.stopActiveTransport();
  }

  private clearStableAndUpgradeTimers(): void {
    if (this.stableResetTimer !== null) {
      clearTimeout(this.stableResetTimer);
      this.stableResetTimer = null;
    }
    if (this.autoUpgradeTimer !== null) {
      clearTimeout(this.autoUpgradeTimer);
      this.autoUpgradeTimer = null;
    }
  }

  private clearLifecycleTimers(): void {
    this.clearStableAndUpgradeTimers();
    if (this.hiddenGraceTimer !== null) {
      clearTimeout(this.hiddenGraceTimer);
      this.hiddenGraceTimer = null;
    }
  }

  private dispatch(event: PlayerFsmEvent): void {
    const next = reducePlayerState(this.state, event);
    if (next !== this.state) {
      this.state = next;
      for (const listener of this.listeners) {
        listener(this.state);
      }
    }
  }
}
