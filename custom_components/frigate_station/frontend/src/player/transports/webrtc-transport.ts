import { isSafeWsProxyUrl, parseTokenExpiryMs } from "../../api/ws-client.js";
import type { TransportKind } from "../types.js";
import type { MediaTransport, TransportStartContext } from "./base.js";

/**
 * Tier 1 Transport: go2rtc WebRTC via HMAC-signed WebSocket Trickle-ICE relay,
 * with automatic fallback to HA WebSocket HTTP SDP signaling (stream/webrtc_offer).
 */
export class WebRtcTransport implements MediaTransport {
  readonly kind: TransportKind = "webrtc";

  private ctx: TransportStartContext | null = null;
  private pc: RTCPeerConnection | null = null;
  private ws: WebSocket | null = null;
  private audioSender: RTCRtpSender | null = null;
  private mediaStream: MediaStream | null = null;
  private wsTimer: ReturnType<typeof setTimeout> | null = null;
  private firstFrameTimer: ReturnType<typeof setTimeout> | null = null;
  private iceGraceTimer: ReturnType<typeof setTimeout> | null = null;
  private firstFrameDelivered = false;
  private stopped = false;
  private fallbackTried = false;
  private videoCleanup: (() => void) | null = null;

  async start(ctx: TransportStartContext): Promise<void> {
    this.stop();
    this.stopped = false;
    this.firstFrameDelivered = false;
    this.fallbackTried = false;
    this.ctx = ctx;

    if (typeof RTCPeerConnection === "undefined") {
      ctx.callbacks.onError(
        "WEBRTC_UNSUPPORTED",
        "RTCPeerConnection ist im Browser nicht verfügbar.",
        true,
      );
      return;
    }

    const wsUrl = isSafeWsProxyUrl(ctx.streamUrls?.webrtc_ws_url);
    if (!wsUrl) {
      await this.startHttpFallback();
      return;
    }

    this.setupFirstFrameWatchdog();
    this.startWsSignaling(wsUrl);
  }

  setMuted(muted: boolean): void {
    if (this.ctx?.videoEl) {
      this.ctx.videoEl.muted = muted;
    }
  }

  async attachPttTrack(track: MediaStreamTrack | null): Promise<void> {
    if (this.audioSender && typeof this.audioSender.replaceTrack === "function") {
      await this.audioSender.replaceTrack(track);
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
        // Ignore close errors
      }
      this.ws = null;
    }

    this.closePeerConnection();

    if (this.ctx?.videoEl) {
      try {
        this.ctx.videoEl.srcObject = null;
      } catch {
        // Ignore detach errors
      }
    }
    this.ctx = null;
  }

  private createPeerConnection(): RTCPeerConnection {
    this.closePeerConnection();
    const ctx = this.ctx!;
    const pc = new RTCPeerConnection({
      iceServers: [],
      bundlePolicy: "max-bundle",
      rtcpMuxPolicy: "require",
    });
    this.pc = pc;
    this.mediaStream = typeof MediaStream !== "undefined" ? new MediaStream() : null;

    const twoWay = Boolean(ctx.streamUrls?.capabilities?.two_way_audio);
    pc.addTransceiver("video", { direction: "recvonly" });
    const audioTx = pc.addTransceiver("audio", {
      direction: twoWay ? "sendrecv" : "recvonly",
    });
    this.audioSender = audioTx.sender ?? null;

    pc.ontrack = (ev: RTCTrackEvent) => {
      if (this.stopped || !this.ctx) return;
      const targetStream = ev.streams?.[0] ?? this.mediaStream;
      if (targetStream && !ev.streams?.[0]) {
        targetStream.addTrack(ev.track);
      }
      const videoEl = this.ctx.videoEl;
      if (videoEl && targetStream) {
        if (videoEl.srcObject !== targetStream) {
          videoEl.srcObject = targetStream;
        }
        videoEl.muted = this.ctx.muted;
        void Promise.resolve(videoEl.play?.()).catch(() => undefined);
      }
      if (videoEl && videoEl.readyState >= 2) {
        this.deliverFirstFrame();
      }
    };

    pc.oniceconnectionstatechange = () => {
      if (this.stopped || !this.ctx) return;
      const state = pc.iceConnectionState;
      if (state === "connected" || state === "completed") {
        this.clearIceGraceTimer();
        return;
      }
      if (state === "failed") {
        this.clearIceGraceTimer();
        if (this.firstFrameDelivered) {
          this.ctx.callbacks.onDisconnected("ICE-Verbindung fehlgeschlagen.");
        } else {
          this.fail("WEBRTC_ICE_FAILED", "WebRTC ICE-Verbindung fehlgeschlagen.");
        }
        return;
      }
      if (state === "disconnected") {
        this.clearIceGraceTimer();
        this.iceGraceTimer = setTimeout(() => {
          if (this.stopped || !this.ctx) return;
          if (pc.iceConnectionState === "disconnected" || pc.iceConnectionState === "failed") {
            if (this.firstFrameDelivered) {
              this.ctx.callbacks.onDisconnected("WebRTC ICE-Verbindung getrennt.");
            } else {
              this.fail("WEBRTC_ICE_DISCONNECTED", "WebRTC ICE-Timeout.");
            }
          }
        }, this.ctx.timings.iceDisconnectedGraceMs);
      }
    };

    this.attachVideoListeners();
    return pc;
  }

  private attachVideoListeners(): void {
    const videoEl = this.ctx?.videoEl;
    if (!videoEl) return;

    if (this.videoCleanup) {
      this.videoCleanup();
      this.videoCleanup = null;
    }

    const onFrame = () => {
      this.deliverFirstFrame();
    };
    videoEl.addEventListener("loadeddata", onFrame);
    videoEl.addEventListener("playing", onFrame);

    this.videoCleanup = () => {
      videoEl.removeEventListener("loadeddata", onFrame);
      videoEl.removeEventListener("playing", onFrame);
    };
  }

  private startWsSignaling(wsUrl: string): void {
    const ctx = this.ctx;
    if (!ctx) return;

    let pc: RTCPeerConnection;
    try {
      pc = this.createPeerConnection();
    } catch (err) {
      this.fail(
        "WEBRTC_INIT_ERROR",
        err instanceof Error ? err.message : "RTCPeerConnection Initialisierung fehlgeschlagen.",
      );
      return;
    }

    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    this.wsTimer = setTimeout(() => {
      if (this.stopped) return;
      if (ws.readyState !== WebSocket.OPEN) {
        try {
          ws.close();
        } catch {
          // ignore
        }
        void this.startHttpFallback();
      }
    }, ctx.timings.wsConnectTimeoutMs);

    pc.onicecandidate = (ev: RTCPeerConnectionIceEvent) => {
      if (this.stopped || ws.readyState !== WebSocket.OPEN) return;
      const cand = ev.candidate ? ev.candidate.candidate : "";
      ws.send(JSON.stringify({ type: "webrtc/candidate", value: cand }));
    };

    ws.onopen = async () => {
      if (this.stopped) return;
      if (this.wsTimer !== null) {
        clearTimeout(this.wsTimer);
        this.wsTimer = null;
      }
      try {
        const offer = await pc.createOffer();
        if (this.stopped) return;
        await pc.setLocalDescription(offer);
        if (this.stopped || ws.readyState !== WebSocket.OPEN) return;
        ws.send(JSON.stringify({ type: "webrtc/offer", value: offer.sdp ?? "" }));
      } catch (err) {
        this.fail(
          "WEBRTC_OFFER_ERROR",
          err instanceof Error ? err.message : "WebRTC Offer fehlgeschlagen.",
        );
      }
    };

    ws.onmessage = async (event: MessageEvent) => {
      if (this.stopped || typeof event.data !== "string") return;
      let msg: { type?: string; value?: string };
      try {
        msg = JSON.parse(event.data) as { type?: string; value?: string };
      } catch {
        return;
      }
      if (msg.type === "webrtc/answer" && typeof msg.value === "string") {
        try {
          await pc.setRemoteDescription({ type: "answer", sdp: msg.value });
        } catch (err) {
          this.fail(
            "WEBRTC_ANSWER_ERROR",
            err instanceof Error ? err.message : "Ungültige WebRTC-Answer.",
          );
        }
      } else if (msg.type === "webrtc/candidate" && typeof msg.value === "string") {
        try {
          await pc.addIceCandidate(
            msg.value ? { candidate: msg.value, sdpMid: "0", sdpMLineIndex: 0 } : null,
          );
        } catch {
          // Ignore non-fatal late candidates
        }
      } else if (msg.type === "error") {
        this.fail("WEBRTC_UPSTREAM_ERROR", msg.value || "go2rtc WebRTC Fehler.");
      }
    };

    ws.onerror = () => {
      if (this.stopped) return;
      if (!this.firstFrameDelivered && !this.fallbackTried) {
        void this.startHttpFallback();
      } else if (this.firstFrameDelivered) {
        this.ctx?.callbacks.onDisconnected("WebRTC-Signaling-WS getrennt.");
      }
    };

    ws.onclose = () => {
      if (this.stopped) return;
      if (!this.firstFrameDelivered && !this.fallbackTried) {
        void this.startHttpFallback();
      }
    };
  }

  private async startHttpFallback(): Promise<void> {
    if (this.stopped || this.fallbackTried || !this.ctx) {
      return;
    }
    this.fallbackTried = true;
    if (this.wsTimer !== null) {
      clearTimeout(this.wsTimer);
      this.wsTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.onopen = null;
        this.ws.onmessage = null;
        this.ws.onerror = null;
        this.ws.onclose = null;
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }

    this.setupFirstFrameWatchdog();

    let pc: RTCPeerConnection;
    try {
      pc = this.createPeerConnection();
    } catch (err) {
      this.fail(
        "WEBRTC_INIT_ERROR",
        err instanceof Error ? err.message : "RTCPeerConnection Fehler.",
      );
      return;
    }

    try {
      const offer = await pc.createOffer();
      if (this.stopped || !this.ctx) return;
      await pc.setLocalDescription(offer);
      await this.waitForIceGathering(pc, this.ctx.timings.iceGatheringCapMs);
      if (this.stopped || !this.ctx) return;

      const sdp = pc.localDescription?.sdp ?? offer.sdp ?? "";
      const answer = await this.ctx.dataSource.sendWebRtcOffer(this.ctx.streamName, sdp);
      if (this.stopped || !this.ctx) return;
      await pc.setRemoteDescription({ type: "answer", sdp: answer.sdp });
    } catch (err) {
      if (!this.stopped) {
        this.fail(
          "WEBRTC_HTTP_FALLBACK_FAILED",
          err instanceof Error ? err.message : "WebRTC SDP Fallback fehlgeschlagen.",
        );
      }
    }
  }

  private waitForIceGathering(pc: RTCPeerConnection, capMs: number): Promise<void> {
    if (pc.iceGatheringState === "complete") {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        pc.removeEventListener?.("icegatheringstatechange", onState);
        resolve();
      };
      const onState = () => {
        if (pc.iceGatheringState === "complete") {
          finish();
        }
      };
      const timer = setTimeout(finish, capMs);
      pc.addEventListener?.("icegatheringstatechange", onState);
    });
  }

  private setupFirstFrameWatchdog(): void {
    if (this.firstFrameTimer !== null) {
      clearTimeout(this.firstFrameTimer);
    }
    const timeoutMs = this.ctx?.timings.firstFrameTimeoutMs ?? 3000;
    this.firstFrameTimer = setTimeout(() => {
      if (!this.stopped && !this.firstFrameDelivered) {
        this.fail("WEBRTC_FIRST_FRAME_TIMEOUT", "WebRTC First-Frame Timeout.");
      }
    }, timeoutMs);
  }

  private deliverFirstFrame(): void {
    if (this.stopped || this.firstFrameDelivered || !this.ctx) return;
    this.firstFrameDelivered = true;
    if (this.firstFrameTimer !== null) {
      clearTimeout(this.firstFrameTimer);
      this.firstFrameTimer = null;
    }
    const caps = this.ctx.streamUrls?.capabilities;
    const receivers = this.pc?.getReceivers?.() ?? [];
    const hasAudioReceiver = receivers.some((r) => r.track?.kind === "audio");
    const tokenExpiresAtMs =
      parseTokenExpiryMs(this.ctx.streamUrls?.webrtc_ws_url) ??
      (this.ctx.streamUrls?.expires_at ? this.ctx.streamUrls.expires_at * 1000 : null);

    this.ctx.callbacks.onFirstFrame({
      hasAudioTrack: caps ? caps.audio : hasAudioReceiver,
      twoWayAudioSupported: Boolean(caps?.two_way_audio),
      audioCodec: caps?.audio_codec ?? null,
      tokenExpiresAtMs,
    });
  }

  private fail(code: string, message: string): void {
    if (this.stopped || !this.ctx) return;
    const cb = this.ctx.callbacks;
    this.stop();
    cb.onError(code, message);
  }

  private closePeerConnection(): void {
    if (!this.pc) return;
    try {
      this.pc.ontrack = null;
      this.pc.onicecandidate = null;
      this.pc.oniceconnectionstatechange = null;
      for (const sender of this.pc.getSenders?.() ?? []) {
        sender.track?.stop();
      }
      for (const receiver of this.pc.getReceivers?.() ?? []) {
        receiver.track?.stop();
      }
      this.pc.close();
    } catch {
      // Ignore cleanup errors
    }
    this.pc = null;
    this.audioSender = null;
    this.mediaStream = null;
  }

  private clearIceGraceTimer(): void {
    if (this.iceGraceTimer !== null) {
      clearTimeout(this.iceGraceTimer);
      this.iceGraceTimer = null;
    }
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
    this.clearIceGraceTimer();
  }
}
