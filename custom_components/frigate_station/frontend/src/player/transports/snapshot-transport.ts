import { isSafeMediaUrl, parseTokenExpiryMs } from "../../api/ws-client.js";
import type { TransportKind } from "../types.js";
import type { MediaTransport, TransportStartContext } from "./base.js";

/**
 * Tier 4 Transport: Double-buffered authenticated JPEG snapshot polling with
 * proactive HMAC token refresh and 3-failure escalation to offline.
 */
export class SnapshotTransport implements MediaTransport {
  readonly kind: TransportKind = "snapshot";

  private ctx: TransportStartContext | null = null;
  private stopped = false;
  private tick = 0;
  private consecutiveFailures = 0;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private currentBaseUrl: string | null = null;
  private preloadImage: HTMLImageElement | null = null;

  async start(ctx: TransportStartContext): Promise<void> {
    this.stop();
    this.stopped = false;
    this.tick = 0;
    this.consecutiveFailures = 0;
    this.ctx = ctx;

    const initialBase =
      isSafeMediaUrl(ctx.streamUrls?.snapshot_url) ??
      isSafeMediaUrl(ctx.fallbackSnapshotUrl);

    if (!initialBase) {
      ctx.callbacks.onError(
        "SNAPSHOT_URL_MISSING",
        "Signierte Snapshot-URL nicht verfügbar.",
        true,
      );
      return;
    }

    this.currentBaseUrl = initialBase;
    this.scheduleTokenRefresh(initialBase, ctx.streamUrls?.expires_at);

    // Emit initial validated snapshot immediately so UI renders without waiting for Image preload
    const initialSrc = this.buildTickUrl(initialBase, this.tick);
    const expiresAtMs =
      parseTokenExpiryMs(initialBase) ??
      (ctx.streamUrls?.expires_at ? ctx.streamUrls.expires_at * 1000 : null);

    this.ctx.callbacks.onSnapshotFrame(initialSrc, expiresAtMs);
    ctx.callbacks.onFirstFrame({
      hasAudioTrack: false,
      twoWayAudioSupported: false,
      audioCodec: null,
      tokenExpiresAtMs: expiresAtMs,
    });

    const intervalMs = ctx.focused
      ? ctx.timings.snapshotIntervalFocusedMs
      : ctx.timings.snapshotIntervalGridMs;

    this.pollTimer = setInterval(() => {
      if (!this.stopped) {
        this.pollNextFrame();
      }
    }, intervalMs);
  }

  stop(): void {
    this.stopped = true;
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.refreshTimer !== null) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    if (this.preloadImage) {
      this.preloadImage.onload = null;
      this.preloadImage.onerror = null;
      this.preloadImage = null;
    }
    this.ctx = null;
  }

  /** Exposed for deterministic unit testing of double-buffering & 3-error escalation. */
  pollNextFrame(): void {
    if (this.stopped || !this.ctx || !this.currentBaseUrl) return;
    this.tick += 1;
    const nextSrc = this.buildTickUrl(this.currentBaseUrl, this.tick);
    const expiresAtMs = parseTokenExpiryMs(this.currentBaseUrl);

    if (typeof Image === "undefined") {
      this.ctx.callbacks.onSnapshotFrame(nextSrc, expiresAtMs);
      return;
    }

    const img = new Image();
    this.preloadImage = img;
    img.onload = () => {
      if (this.stopped || !this.ctx || this.preloadImage !== img) return;
      this.consecutiveFailures = 0;
      this.ctx.callbacks.onSnapshotFrame(nextSrc, expiresAtMs);
    };
    img.onerror = () => {
      if (this.stopped || !this.ctx || this.preloadImage !== img) return;
      this.consecutiveFailures += 1;
      if (this.consecutiveFailures >= 3) {
        const cb = this.ctx.callbacks;
        this.stop();
        cb.onError(
          "SNAPSHOT_FAILED",
          "Snapshot-Abruf 3x in Folge fehlgeschlagen.",
          true,
        );
      }
    };
    img.src = nextSrc;
  }

  private buildTickUrl(baseUrl: string, tick: number): string {
    const ctx = this.ctx;
    const sep = baseUrl.includes("?") ? "&" : "?";
    const bboxParam = ctx?.bbox ? "1" : "0";
    const zonesParam = ctx?.zones ? "1" : "0";
    return `${baseUrl}${sep}bbox=${bboxParam}&zones=${zonesParam}&t=${tick}`;
  }

  private scheduleTokenRefresh(url: string, expiresAtSeconds?: number): void {
    if (this.refreshTimer !== null) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    if (!this.ctx) return;

    const expMs =
      parseTokenExpiryMs(url) ??
      (expiresAtSeconds ? expiresAtSeconds * 1000 : null);
    if (!expMs) return;

    const leadMs = this.ctx.timings.tokenRefreshLeadMs;
    const rawDelayMs = expMs - Date.now() - leadMs;
    const delayMs = Math.min(2_147_483_647, Math.max(1000, rawDelayMs));

    this.refreshTimer = setTimeout(async () => {
      if (this.stopped || !this.ctx) return;
      try {
        const refreshed = await this.ctx.dataSource.getStreamUrls(
          this.ctx.streamName,
          this.ctx.cameraName,
        );
        if (this.stopped || !this.ctx) return;
        const safeSnapshot = isSafeMediaUrl(refreshed.snapshot_url);
        if (safeSnapshot) {
          this.currentBaseUrl = safeSnapshot;
          this.ctx.callbacks.onTokenRefreshed(refreshed);
          this.scheduleTokenRefresh(safeSnapshot, refreshed.expires_at);
        }
      } catch {
        // Retry on next poll cycle or let existing URL run until 3 failures
      }
    }, delayMs);
  }
}
