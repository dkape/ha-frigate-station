import { isSafeWsProxyUrl, parseTokenExpiryMs } from "../../api/ws-client.js";
import type { TransportKind } from "../types.js";
import type { MediaTransport, TransportStartContext } from "./base.js";

const CANDIDATE_MSE_CODECS = [
  'video/mp4; codecs="avc1.640029, mp4a.40.2"',
  'video/mp4; codecs="avc1.4d0029, mp4a.40.2"',
  'video/mp4; codecs="avc1.640029, opus"',
  'video/mp4; codecs="avc1.640029"',
  'video/mp4; codecs="avc1.4d0029"',
  'video/mp4; codecs="avc1.42E01E"',
  'video/mp4; codecs="hvc1.1.6.L153.B0"',
] as const;

const CODEC_REQUEST_TOKENS = [
  "avc1.640029",
  "avc1.4d0029",
  "avc1.42E01E",
  "hvc1.1.6.L153.B0",
  "mp4a.40.2",
  "opus",
] as const;

export function getMseConstructor(): typeof MediaSource | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as unknown as {
    ManagedMediaSource?: typeof MediaSource;
    MediaSource?: typeof MediaSource;
  };
  return win.ManagedMediaSource ?? win.MediaSource ?? null;
}

export function getSupportedMseCodecs(MseCtor: typeof MediaSource): string[] {
  const supportedVideo = CANDIDATE_MSE_CODECS.some((mime) =>
    MseCtor.isTypeSupported(mime),
  );
  if (!supportedVideo) {
    return [];
  }
  return CODEC_REQUEST_TOKENS.filter((token) => {
    const isAudio = token === "mp4a.40.2" || token === "opus";
    const mime = isAudio
      ? `audio/mp4; codecs="${token}"`
      : `video/mp4; codecs="${token}"`;
    return MseCtor.isTypeSupported(mime);
  });
}

/**
 * Tier 2 Transport: go2rtc fMP4 over authenticated WebSocket + MediaSource FIFO queue.
 * Skips PCMA audio in fMP4 negotiation and surfaces hasAudioTrack transparently.
 */
export class MseTransport implements MediaTransport {
  readonly kind: TransportKind = "mse";

  private ctx: TransportStartContext | null = null;
  private ws: WebSocket | null = null;
  private mediaSource: MediaSource | null = null;
  private sourceBuffer: SourceBuffer | null = null;
  private objectUrl: string | null = null;
  private queue: ArrayBuffer[] = [];
  private negotiatedMime: string | null = null;
  private stopped = false;
  private firstFrameDelivered = false;
  private lastProgressAtMs = Date.now();
  private wsTimer: ReturnType<typeof setTimeout> | null = null;
  private firstFrameTimer: ReturnType<typeof setTimeout> | null = null;
  private stallTimer: ReturnType<typeof setInterval> | null = null;
  private videoCleanup: (() => void) | null = null;

  async start(ctx: TransportStartContext): Promise<void> {
    this.stop();
    this.stopped = false;
    this.firstFrameDelivered = false;
    this.queue = [];
    this.negotiatedMime = null;
    this.lastProgressAtMs = Date.now();
    this.ctx = ctx;

    const MseCtor = getMseConstructor();
    if (!MseCtor) {
      ctx.callbacks.onError("MSE_UNSUPPORTED", "MediaSource API nicht verfügbar.", true);
      return;
    }

    const wsUrl = isSafeWsProxyUrl(ctx.streamUrls?.mse_ws_url);
    if (!wsUrl) {
      ctx.callbacks.onError("MSE_URL_MISSING", "Keine gültige MSE-Proxy-URL.", true);
      return;
    }

    const codecs = getSupportedMseCodecs(MseCtor);
    if (codecs.length === 0) {
      ctx.callbacks.onError("MSE_NO_CODECS", "Keine unterstützten fMP4-Codecs.", true);
      return;
    }

    const mediaSource = new MseCtor();
    this.mediaSource = mediaSource;
    const objectUrl = URL.createObjectURL(mediaSource);
    this.objectUrl = objectUrl;

    if (ctx.videoEl) {
      ctx.videoEl.src = objectUrl;
      ctx.videoEl.muted = ctx.muted;
      this.attachVideoListeners();
      void Promise.resolve(ctx.videoEl.play?.()).catch(() => undefined);
    }

    this.firstFrameTimer = setTimeout(() => {
      if (!this.stopped && !this.firstFrameDelivered) {
        this.fail("MSE_FIRST_FRAME_TIMEOUT", "MSE First-Frame Timeout.");
      }
    }, ctx.timings.firstFrameTimeoutMs);

    const openSocket = () => {
      if (this.stopped) return;
      const ws = new WebSocket(wsUrl);
      ws.binaryType = "arraybuffer";
      this.ws = ws;

      this.wsTimer = setTimeout(() => {
        if (!this.stopped && ws.readyState !== WebSocket.OPEN) {
          this.fail("MSE_WS_TIMEOUT", "MSE WebSocket Connect-Timeout.");
        }
      }, ctx.timings.wsConnectTimeoutMs);

      ws.onopen = () => {
        if (this.stopped) return;
        if (this.wsTimer !== null) {
          clearTimeout(this.wsTimer);
          this.wsTimer = null;
        }
        ws.send(JSON.stringify({ type: "mse", value: codecs.join(",") }));
      };

      ws.onmessage = (ev: MessageEvent) => {
        if (this.stopped) return;
        this.lastProgressAtMs = Date.now();
        if (typeof ev.data === "string") {
          this.handleTextFrame(ev.data, MseCtor);
        } else if (ev.data instanceof ArrayBuffer) {
          this.enqueueChunk(ev.data);
        }
      };

      ws.onerror = () => {
        if (this.stopped) return;
        if (this.firstFrameDelivered) {
          this.ctx?.callbacks.onDisconnected("MSE WebSocket Fehler.");
        } else {
          this.fail("MSE_WS_ERROR", "MSE WebSocket Fehler.");
        }
      };

      ws.onclose = () => {
        if (this.stopped) return;
        if (this.firstFrameDelivered) {
          this.ctx?.callbacks.onDisconnected("MSE WebSocket geschlossen.");
        } else {
          this.fail("MSE_WS_CLOSED", "MSE WebSocket vor First-Frame geschlossen.");
        }
      };
    };

    if (mediaSource.readyState === "open") {
      openSocket();
    } else {
      mediaSource.addEventListener("sourceopen", openSocket, { once: true });
    }

    this.stallTimer = setInterval(() => {
      if (this.stopped || !this.ctx || !this.firstFrameDelivered) return;
      if (Date.now() - this.lastProgressAtMs > this.ctx.timings.stallTimeoutMs) {
        this.ctx.callbacks.onDisconnected("MSE Decoder-Stall (>5s).");
      }
    }, 1000);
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

    if (this.ws) {
      try {
        this.ws.onopen = null;
        this.ws.onmessage = null;
        this.ws.onerror = null;
        this.ws.onclose = null;
        if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
          this.ws.close();
        }
      } catch {
        // ignore
      }
      this.ws = null;
    }

    if (this.mediaSource && this.mediaSource.readyState === "open") {
      try {
        this.mediaSource.endOfStream();
      } catch {
        // ignore
      }
    }
    this.mediaSource = null;
    this.sourceBuffer = null;
    this.queue = [];

    if (this.ctx?.videoEl) {
      try {
        this.ctx.videoEl.removeAttribute("src");
        this.ctx.videoEl.load?.();
      } catch {
        // ignore
      }
    }

    if (this.objectUrl) {
      try {
        URL.revokeObjectURL(this.objectUrl);
      } catch {
        // ignore
      }
      this.objectUrl = null;
    }
    this.ctx = null;
  }

  private handleTextFrame(raw: string, MseCtor: typeof MediaSource): void {
    let msg: { type?: string; value?: string };
    try {
      msg = JSON.parse(raw) as { type?: string; value?: string };
    } catch {
      return;
    }
    if (msg.type === "error") {
      this.fail("MSE_UPSTREAM_ERROR", msg.value || "MSE Upstream-Fehler.");
      return;
    }
    if (msg.type !== "mse" || typeof msg.value !== "string" || !this.mediaSource) {
      return;
    }
    const mime = msg.value;
    if (!MseCtor.isTypeSupported(mime)) {
      this.fail("MSE_CODEC_REJECTED", `Codec nicht unterstützt: ${mime}`);
      return;
    }
    try {
      this.negotiatedMime = mime;
      const sb = this.mediaSource.addSourceBuffer(mime);
      this.sourceBuffer = sb;
      sb.addEventListener("updateend", () => {
        if (this.stopped) return;
        this.maintainBufferHygiene();
        this.flushQueue();
      });
      sb.addEventListener("error", () => {
        if (!this.stopped) {
          this.fail("MSE_SOURCE_BUFFER_ERROR", "SourceBuffer Fehler.");
        }
      });
      this.flushQueue();
    } catch (err) {
      this.fail(
        "MSE_ADD_BUFFER_FAILED",
        err instanceof Error ? err.message : "addSourceBuffer fehlgeschlagen.",
      );
    }
  }

  private enqueueChunk(buf: ArrayBuffer): void {
    this.queue.push(buf);
    if (this.queue.length > 60) {
      this.queue.splice(0, this.queue.length - 60);
    }
    this.flushQueue();
  }

  private flushQueue(): void {
    const sb = this.sourceBuffer;
    if (this.stopped || !sb || sb.updating || this.queue.length === 0) {
      return;
    }
    const next = this.queue.shift()!;
    try {
      sb.appendBuffer(next);
    } catch (err) {
      if (err instanceof DOMException && err.name === "QuotaExceededError") {
        this.trimToRecentSeconds(4);
        this.queue.unshift(next);
      } else {
        this.fail(
          "MSE_APPEND_ERROR",
          err instanceof Error ? err.message : "appendBuffer fehlgeschlagen.",
        );
      }
    }
  }

  private maintainBufferHygiene(): void {
    const sb = this.sourceBuffer;
    const videoEl = this.ctx?.videoEl;
    if (!sb || sb.updating || sb.buffered.length === 0) return;

    const start = sb.buffered.start(0);
    const end = sb.buffered.end(sb.buffered.length - 1);
    if (end - start > 30) {
      try {
        sb.remove(start, end - 10);
      } catch {
        // ignore
      }
    }

    if (videoEl && Number.isFinite(videoEl.currentTime)) {
      const drift = end - videoEl.currentTime;
      if (drift > 3.5) {
        videoEl.currentTime = Math.max(0, end - 0.25);
        videoEl.playbackRate = 1.0;
      } else if (drift > 1.5) {
        videoEl.playbackRate = 1.08;
      } else if (videoEl.playbackRate !== 1.0) {
        videoEl.playbackRate = 1.0;
      }
    }
  }

  private trimToRecentSeconds(keepSeconds: number): void {
    const sb = this.sourceBuffer;
    if (!sb || sb.updating || sb.buffered.length === 0) return;
    const start = sb.buffered.start(0);
    const end = sb.buffered.end(sb.buffered.length - 1);
    if (end - start > keepSeconds) {
      try {
        sb.remove(start, end - keepSeconds);
      } catch {
        // ignore
      }
    }
  }

  private attachVideoListeners(): void {
    const videoEl = this.ctx?.videoEl;
    if (!videoEl) return;

    const onFrame = () => this.deliverFirstFrame();
    videoEl.addEventListener("loadeddata", onFrame);
    videoEl.addEventListener("playing", onFrame);
    this.videoCleanup = () => {
      videoEl.removeEventListener("loadeddata", onFrame);
      videoEl.removeEventListener("playing", onFrame);
    };
  }

  private deliverFirstFrame(): void {
    if (this.stopped || this.firstFrameDelivered || !this.ctx) return;
    this.firstFrameDelivered = true;
    if (this.firstFrameTimer !== null) {
      clearTimeout(this.firstFrameTimer);
      this.firstFrameTimer = null;
    }

    const caps = this.ctx.streamUrls?.capabilities;
    const mimeHasAudio =
      Boolean(this.negotiatedMime?.includes("mp4a")) ||
      Boolean(this.negotiatedMime?.includes("opus"));
    const hasAudioTrack = Boolean(caps?.mse_audio_supported || mimeHasAudio);
    const tokenExpiresAtMs =
      parseTokenExpiryMs(this.ctx.streamUrls?.mse_ws_url) ??
      (this.ctx.streamUrls?.expires_at ? this.ctx.streamUrls.expires_at * 1000 : null);

    this.ctx.callbacks.onFirstFrame({
      hasAudioTrack,
      twoWayAudioSupported: false,
      audioCodec: hasAudioTrack ? (caps?.audio_codec ?? "aac/opus") : null,
      tokenExpiresAtMs,
    });
  }

  private fail(code: string, message: string): void {
    if (this.stopped || !this.ctx) return;
    const cb = this.ctx.callbacks;
    this.stop();
    cb.onError(code, message);
  }

  private clearTimers(): void {
    if (this.wsTimer !== null) {
      clearTimeout(this.wsTimer);
      this.wsTimer = null;
    }
    if (this.firstFrameTimer !== null) {
      clearTimeout(this.firstFrameTimer);
      this.firstFrameTimer = null;
    }
    if (this.stallTimer !== null) {
      clearInterval(this.stallTimer);
      this.stallTimer = null;
    }
  }
}
