import Hls from "hls.js/dist/hls.light.mjs";
import { isSafeMediaUrl, parseTokenExpiryMs } from "../../api/ws-client.js";
import {
  computeDriftCorrection,
  computeVodWindow,
  isTimestampInsideVodWindow,
} from "../../state/sync-playback.js";
import type {
  PlaybackRateOption,
  VodPlaybackStatus,
  VodSessionWindow,
} from "../../types.js";
import type { PlayerDataSource } from "../types.js";

export interface VodHlsTransportCallbacks {
  onLoading: (window: VodSessionWindow) => void;
  onReady: (info: {
    window: VodSessionWindow;
    tokenExpiresAtMs: number | null;
    paused: boolean;
    playbackRate: PlaybackRateOption;
  }) => void;
  onTimeUpdate: (unixTimestamp: number) => void;
  onStatusChange: (status: VodPlaybackStatus, reason?: string | null) => void;
  onError: (code: string, message: string) => void;
  onTokenRefreshed: (tokenExpiresAtMs: number | null) => void;
}

export interface VodHlsTransportStartContext {
  cameraName: string;
  videoEl: HTMLVideoElement | null;
  dataSource: PlayerDataSource;
  timestamp: number;
  paused: boolean;
  playbackRate: PlaybackRateOption;
  muted: boolean;
  callbacks: VodHlsTransportCallbacks;
  nowSec?: number;
  tokenRefreshLeadMs?: number;
}

export interface VodHlsTransportLike {
  startVod(ctx: VodHlsTransportStartContext): Promise<void>;
  seekTo(timestampSec: number, nowSec?: number): Promise<void>;
  setPaused(paused: boolean): void;
  setPlaybackRate(rate: PlaybackRateOption): void;
  setMuted(muted: boolean): void;
  syncClock(masterTimestamp: number, baseRate: PlaybackRateOption): void;
  getCurrentUnixTimestamp(): number | null;
  getWindow(): VodSessionWindow | null;
  stop(): void;
}

/**
 * Seekable 30-minute sliding-window VOD-HLS transport backed by Frigate's
 * HMAC-signed VOD proxy. Supports Fast-Path In-Window Seeking, proactive token
 * refresh, hls.js, and Safari native HLS.
 */
export class VodHlsTransport implements VodHlsTransportLike {
  private ctx: VodHlsTransportStartContext | null = null;
  private hls: Hls | null = null;
  private window: VodSessionWindow | null = null;
  private tokenExpiresAtMs: number | null = null;
  private paused = false;
  private playbackRate: PlaybackRateOption = 1;
  private stopped = false;
  private networkRetryCount = 0;
  private readyDelivered = false;
  private targetOffsetSec = 0;
  private loadSeq = 0;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private timeUpdateTimer: ReturnType<typeof setInterval> | null = null;
  private videoCleanup: (() => void) | null = null;

  async startVod(ctx: VodHlsTransportStartContext): Promise<void> {
    this.stop();
    this.stopped = false;
    this.ctx = ctx;
    this.paused = ctx.paused;
    this.playbackRate = ctx.playbackRate;
    this.networkRetryCount = 0;
    await this.loadWindow(ctx.timestamp, false, ctx.nowSec);
  }

  async seekTo(timestampSec: number, nowSec?: number): Promise<void> {
    if (this.stopped || !this.ctx) return;

    const tokenRemainingMs =
      this.tokenExpiresAtMs !== null
        ? this.tokenExpiresAtMs - Date.now()
        : Number.POSITIVE_INFINITY;

    if (
      this.window &&
      isTimestampInsideVodWindow(this.window, timestampSec, 15) &&
      tokenRemainingMs > 30_000
    ) {
      const span = Math.max(0, this.window.end - this.window.start);
      const offset = Math.min(span, Math.max(0, timestampSec - this.window.start));
      this.targetOffsetSec = offset;
      const videoEl = this.ctx.videoEl;
      if (videoEl) {
        try {
          videoEl.currentTime = offset;
          videoEl.playbackRate = this.playbackRate;
          if (this.paused) {
            videoEl.pause?.();
          } else {
            void Promise.resolve(videoEl.play?.()).catch(() => undefined);
          }
        } catch {
          // ignore media seek exceptions in headless DOM
        }
      }
      this.ctx.callbacks.onTimeUpdate(this.window.start + offset);
      this.ctx.callbacks.onStatusChange(this.paused ? "paused" : "playing", null);
      return;
    }

    await this.loadWindow(timestampSec, false, nowSec);
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    const videoEl = this.ctx?.videoEl;
    if (videoEl) {
      if (paused) {
        videoEl.pause?.();
      } else {
        videoEl.playbackRate = this.playbackRate;
        void Promise.resolve(videoEl.play?.()).catch(() => undefined);
      }
    }
    this.ctx?.callbacks.onStatusChange(paused ? "paused" : "playing", null);
  }

  setPlaybackRate(rate: PlaybackRateOption): void {
    this.playbackRate = rate;
    if (this.ctx?.videoEl) {
      this.ctx.videoEl.playbackRate = rate;
    }
  }

  setMuted(muted: boolean): void {
    if (this.ctx?.videoEl) {
      this.ctx.videoEl.muted = muted;
    }
  }

  syncClock(masterTimestamp: number, baseRate: PlaybackRateOption): void {
    if (this.stopped || !this.ctx || !this.window || this.paused) return;
    const current = this.getCurrentUnixTimestamp();
    if (current === null) return;
    const correction = computeDriftCorrection(masterTimestamp, current, baseRate);
    if (correction.action === "nudge" && this.ctx.videoEl) {
      this.ctx.videoEl.playbackRate = correction.playbackRate;
    } else if (correction.action === "resync" && correction.targetTimestamp !== undefined) {
      if (this.ctx.videoEl) {
        this.ctx.videoEl.playbackRate = baseRate;
      }
      void this.seekTo(correction.targetTimestamp);
    } else if (correction.action === "none" && this.ctx.videoEl) {
      if (this.ctx.videoEl.playbackRate !== baseRate) {
        this.ctx.videoEl.playbackRate = baseRate;
      }
    }
  }

  getCurrentUnixTimestamp(): number | null {
    if (!this.window) return null;
    const videoEl = this.ctx?.videoEl;
    if (!videoEl || !Number.isFinite(videoEl.currentTime)) {
      return this.window.start + this.targetOffsetSec;
    }
    return this.window.start + Math.max(0, videoEl.currentTime);
  }

  getWindow(): VodSessionWindow | null {
    return this.window;
  }

  stop(): void {
    this.stopped = true;
    this.loadSeq += 1;
    this.clearTimers();

    if (this.videoCleanup) {
      this.videoCleanup();
      this.videoCleanup = null;
    }

    if (this.hls) {
      try {
        this.hls.destroy();
      } catch {
        // ignore
      }
      this.hls = null;
    }

    if (this.ctx?.videoEl) {
      try {
        this.ctx.videoEl.playbackRate = 1;
        this.ctx.videoEl.removeAttribute("src");
        this.ctx.videoEl.load?.();
      } catch {
        // ignore
      }
    }

    this.window = null;
    this.tokenExpiresAtMs = null;
    this.readyDelivered = false;
    this.ctx = null;
  }

  private async loadWindow(
    targetTimestamp: number,
    isRefresh: boolean,
    nowSecOverride?: number,
  ): Promise<void> {
    const ctx = this.ctx;
    if (this.stopped || !ctx) return;

    const seq = ++this.loadSeq;
    const nowSec = nowSecOverride ?? Math.floor(Date.now() / 1000);
    const nextWindow = isRefresh && this.window
      ? this.window
      : computeVodWindow(targetTimestamp, nowSec);

    if (!isRefresh) {
      this.window = nextWindow;
      this.readyDelivered = false;
      ctx.callbacks.onLoading(nextWindow);
      ctx.callbacks.onStatusChange("loading", null);
    }

    let masterUrl: string | null = null;
    try {
      const res = await ctx.dataSource.getVodUrl(
        ctx.cameraName,
        nextWindow.start,
        nextWindow.end,
      );
      masterUrl = isSafeMediaUrl(res.master_url);
    } catch (err) {
      if (this.stopped || seq !== this.loadSeq) return;
      ctx.callbacks.onStatusChange("error", null);
      ctx.callbacks.onError(
        "VOD_URL_ERROR",
        err instanceof Error ? err.message : "VOD-URL konnte nicht geladen werden.",
      );
      return;
    }

    if (this.stopped || !this.ctx || seq !== this.loadSeq) return;
    if (!masterUrl) {
      this.ctx.callbacks.onStatusChange("error", null);
      this.ctx.callbacks.onError("VOD_UNSAFE_URL", "Unsichere VOD-HLS-URL.");
      return;
    }

    this.window = nextWindow;
    this.tokenExpiresAtMs = parseTokenExpiryMs(masterUrl);
    if (isRefresh) {
      this.ctx.callbacks.onTokenRefreshed(this.tokenExpiresAtMs);
    }
    this.scheduleTokenRefresh();

    const span = Math.max(0, nextWindow.end - nextWindow.start);
    const offsetSec = isRefresh
      ? Math.min(span, Math.max(0, this.ctx.videoEl?.currentTime ?? this.targetOffsetSec))
      : Math.min(span, Math.max(0, targetTimestamp - nextWindow.start));
    this.targetOffsetSec = offsetSec;

    const videoEl = this.ctx.videoEl;
    if (!videoEl) {
      this.readyDelivered = true;
      this.ctx.callbacks.onReady({
        window: nextWindow,
        tokenExpiresAtMs: this.tokenExpiresAtMs,
        paused: this.paused,
        playbackRate: this.playbackRate,
      });
      this.ctx.callbacks.onTimeUpdate(nextWindow.start + offsetSec);
      return;
    }

    this.attachVideoListeners(nextWindow);
    this.startTimeUpdateLoop();

    const nativeSupport =
      typeof videoEl.canPlayType === "function"
        ? videoEl.canPlayType("application/vnd.apple.mpegurl")
        : "";

    if (nativeSupport) {
      const onLoadedMetadata = () => {
        if (this.stopped || seq !== this.loadSeq) return;
        try {
          videoEl.currentTime = offsetSec;
          videoEl.playbackRate = this.playbackRate;
        } catch {
          // ignore
        }
        if (this.paused) {
          videoEl.pause?.();
        } else {
          void Promise.resolve(videoEl.play?.()).catch(() => undefined);
        }
      };
      videoEl.addEventListener("loadedmetadata", onLoadedMetadata, { once: true });
      videoEl.muted = this.ctx.muted;
      videoEl.src = masterUrl;
      return;
    }

    if (!Hls.isSupported()) {
      this.ctx.callbacks.onStatusChange("error", null);
      this.ctx.callbacks.onError(
        "VOD_HLS_UNSUPPORTED",
        "HLS wird vom Browser nicht unterstützt.",
      );
      return;
    }

    if (this.hls) {
      try {
        this.hls.destroy();
      } catch {
        // ignore
      }
      this.hls = null;
    }

    const hls = new Hls({
      enableWorker: false,
      lowLatencyMode: false,
      startPosition: offsetSec,
      maxBufferLength: 30,
      maxMaxBufferLength: 60,
      xhrSetup: (xhr: XMLHttpRequest) => {
        xhr.withCredentials = false;
      },
    });
    this.hls = hls;

    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      if (this.stopped || seq !== this.loadSeq || !this.ctx) return;
      try {
        videoEl.currentTime = offsetSec;
        videoEl.playbackRate = this.playbackRate;
      } catch {
        // ignore
      }
      videoEl.muted = this.ctx.muted;
      if (this.paused) {
        videoEl.pause?.();
      } else {
        void Promise.resolve(videoEl.play?.()).catch(() => undefined);
      }
      this.deliverReady(nextWindow);
    });

    hls.on(Hls.Events.ERROR, (_evt, data) => {
      if (this.stopped || seq !== this.loadSeq || !data?.fatal || !this.ctx) return;
      if (
        data.type === Hls.ErrorTypes.NETWORK_ERROR &&
        this.networkRetryCount < 1
      ) {
        this.networkRetryCount += 1;
        const curTs = this.getCurrentUnixTimestamp() ?? targetTimestamp;
        void this.loadWindow(curTs, true);
        return;
      }
      this.ctx.callbacks.onStatusChange("error", null);
      this.ctx.callbacks.onError(
        "VOD_HLS_FATAL_ERROR",
        `VOD-HLS Fehler (${data.details ?? "fatal"})`,
      );
    });

    hls.loadSource(masterUrl);
    hls.attachMedia(videoEl);
  }

  private deliverReady(window: VodSessionWindow): void {
    if (this.stopped || this.readyDelivered || !this.ctx) return;
    this.readyDelivered = true;
    this.ctx.callbacks.onReady({
      window,
      tokenExpiresAtMs: this.tokenExpiresAtMs,
      paused: this.paused,
      playbackRate: this.playbackRate,
    });
  }

  private attachVideoListeners(window: VodSessionWindow): void {
    if (this.videoCleanup) {
      this.videoCleanup();
      this.videoCleanup = null;
    }
    const videoEl = this.ctx?.videoEl;
    if (!videoEl) return;

    const onFrame = () => {
      if (this.stopped || !this.ctx) return;
      this.deliverReady(window);
    };

    const onError = () => {
      if (!this.stopped && !this.hls && this.ctx) {
        this.ctx.callbacks.onStatusChange("error", null);
        this.ctx.callbacks.onError(
          "VOD_NATIVE_HLS_ERROR",
          "Native VOD-HLS Wiedergabe fehlgeschlagen.",
        );
      }
    };

    videoEl.addEventListener("loadeddata", onFrame);
    videoEl.addEventListener("playing", onFrame);
    videoEl.addEventListener("error", onError);
    this.videoCleanup = () => {
      videoEl.removeEventListener("loadeddata", onFrame);
      videoEl.removeEventListener("playing", onFrame);
      videoEl.removeEventListener("error", onError);
    };
  }

  private startTimeUpdateLoop(): void {
    if (this.timeUpdateTimer !== null) {
      clearInterval(this.timeUpdateTimer);
    }
    this.timeUpdateTimer = setInterval(() => {
      if (this.stopped || !this.ctx || this.paused) return;
      const ts = this.getCurrentUnixTimestamp();
      if (ts !== null) {
        this.ctx.callbacks.onTimeUpdate(ts);
      }
    }, 250);
  }

  private scheduleTokenRefresh(): void {
    if (this.refreshTimer !== null) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    if (!this.tokenExpiresAtMs) return;
    const leadMs = this.ctx?.tokenRefreshLeadMs ?? 30_000;
    const delayMs = Math.min(
      2_147_483_647,
      Math.max(5_000, this.tokenExpiresAtMs - Date.now() - leadMs),
    );
    this.refreshTimer = setTimeout(() => {
      if (this.stopped) return;
      const current = this.getCurrentUnixTimestamp() ?? this.window?.start ?? 1;
      void this.loadWindow(current, true);
    }, delayMs);
  }

  private clearTimers(): void {
    if (this.refreshTimer !== null) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    if (this.timeUpdateTimer !== null) {
      clearInterval(this.timeUpdateTimer);
      this.timeUpdateTimer = null;
    }
  }
}
