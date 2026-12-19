import Hls from "hls.js/dist/hls.light.mjs";
import { isSafeMediaUrl, parseTokenExpiryMs } from "../../api/ws-client.js";
import type { TransportKind } from "../types.js";
import type { MediaTransport, TransportStartContext } from "./base.js";

/**
 * Tier 3 Transport: Rolling-Window Near-Live VOD-HLS via authenticated HA Proxy.
 * Fast-fails immediately without network requests when camera recording is disabled.
 */
export class HlsTransport implements MediaTransport {
  readonly kind: TransportKind = "hls";

  private ctx: TransportStartContext | null = null;
  private hls: Hls | null = null;
  private stopped = false;
  private firstFrameDelivered = false;
  private refreshCount = 0;
  private firstFrameTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private videoCleanup: (() => void) | null = null;

  async start(ctx: TransportStartContext): Promise<void> {
    this.stop();
    this.stopped = false;
    this.firstFrameDelivered = false;
    this.refreshCount = 0;
    this.ctx = ctx;

    if (!ctx.recordEnabled) {
      ctx.callbacks.onError(
        "HLS_RECORDINGS_DISABLED",
        "Aufnahmen deaktiviert — HLS-VOD übersprungen.",
        true,
      );
      return;
    }

    await this.loadRollingWindow(false);
  }

  setMuted(muted: boolean): void {
    if (this.ctx?.videoEl) {
      this.ctx.videoEl.muted = muted;
    }
  }

  stop(): void {
    this.stopped = true;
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
        this.ctx.videoEl.removeAttribute("src");
        this.ctx.videoEl.load?.();
      } catch {
        // ignore
      }
    }
    this.ctx = null;
  }

  private async loadRollingWindow(isRefresh: boolean): Promise<void> {
    const ctx = this.ctx;
    if (this.stopped || !ctx) return;

    const nowSec = Math.floor(Date.now() / 1000);
    let masterUrl: string | null = null;
    try {
      const vod = await ctx.dataSource.getVodUrl(
        ctx.cameraName,
        nowSec - 90,
        nowSec + 30,
      );
      masterUrl = isSafeMediaUrl(vod.master_url);
    } catch (err) {
      this.fail(
        "HLS_VOD_URL_ERROR",
        err instanceof Error ? err.message : "VOD-URL konnte nicht geladen werden.",
      );
      return;
    }

    if (this.stopped || !this.ctx) return;
    if (!masterUrl) {
      this.fail("HLS_UNSAFE_URL", "Unsichere VOD-HLS-URL.");
      return;
    }

    const tokenExpiresAtMs = parseTokenExpiryMs(masterUrl);
    this.scheduleWindowRefresh(tokenExpiresAtMs);

    const videoEl = this.ctx.videoEl;
    if (!videoEl) {
      this.fail("HLS_NO_VIDEO_ELEMENT", "Kein Video-Element verfügbar.");
      return;
    }

    if (!isRefresh) {
      this.attachVideoListeners();
      this.firstFrameTimer = setTimeout(() => {
        if (!this.stopped && !this.firstFrameDelivered) {
          this.fail("HLS_FIRST_FRAME_TIMEOUT", "HLS First-Frame Timeout.");
        }
      }, ctx.timings.firstFrameTimeoutMs);
    }

    const nativeSupport =
      typeof videoEl.canPlayType === "function"
        ? videoEl.canPlayType("application/vnd.apple.mpegurl")
        : "";

    if (nativeSupport) {
      videoEl.src = masterUrl;
      videoEl.muted = ctx.muted;
      void Promise.resolve(videoEl.play?.()).catch(() => undefined);
      return;
    }

    if (!Hls.isSupported()) {
      this.fail("HLS_UNSUPPORTED", "HLS wird vom Browser nicht unterstützt.");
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
      maxBufferLength: 15,
      maxMaxBufferLength: 30,
      xhrSetup: (xhr: XMLHttpRequest) => {
        xhr.withCredentials = false;
      },
    });
    this.hls = hls;

    hls.on(Hls.Events.ERROR, (_evt, data) => {
      if (this.stopped || !data?.fatal) return;
      if (
        data.type === Hls.ErrorTypes.NETWORK_ERROR &&
        this.refreshCount < 1
      ) {
        this.refreshCount += 1;
        void this.loadRollingWindow(true);
        return;
      }
      this.fail("HLS_FATAL_ERROR", `HLS Fehler (${data.details ?? "fatal"})`);
    });

    hls.loadSource(masterUrl);
    hls.attachMedia(videoEl);
    videoEl.muted = ctx.muted;
    void Promise.resolve(videoEl.play?.()).catch(() => undefined);
  }

  private scheduleWindowRefresh(tokenExpiresAtMs: number | null): void {
    if (this.refreshTimer !== null) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    const leadMs = this.ctx?.timings.tokenRefreshLeadMs ?? 30_000;
    const windowMs = 90_000;
    const delayMs = tokenExpiresAtMs
      ? Math.min(
          2_147_483_647,
          Math.max(5000, Math.min(windowMs, tokenExpiresAtMs - Date.now() - leadMs)),
        )
      : windowMs;

    this.refreshTimer = setTimeout(() => {
      if (!this.stopped) {
        void this.loadRollingWindow(true);
      }
    }, delayMs);
  }

  private attachVideoListeners(): void {
    const videoEl = this.ctx?.videoEl;
    if (!videoEl) return;

    const onFrame = () => {
      if (this.stopped || this.firstFrameDelivered || !this.ctx) return;
      this.firstFrameDelivered = true;
      if (this.firstFrameTimer !== null) {
        clearTimeout(this.firstFrameTimer);
        this.firstFrameTimer = null;
      }
      this.ctx.callbacks.onFirstFrame({
        hasAudioTrack: true,
        twoWayAudioSupported: false,
        audioCodec: "aac",
      });
    };

    const onError = () => {
      if (!this.stopped && !this.hls) {
        this.fail("HLS_NATIVE_ERROR", "Native HLS Wiedergabe fehlgeschlagen.");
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

  private fail(code: string, message: string): void {
    if (this.stopped || !this.ctx) return;
    const cb = this.ctx.callbacks;
    this.stop();
    cb.onError(code, message);
  }

  private clearTimers(): void {
    if (this.firstFrameTimer !== null) {
      clearTimeout(this.firstFrameTimer);
      this.firstFrameTimer = null;
    }
    if (this.refreshTimer !== null) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }
}
