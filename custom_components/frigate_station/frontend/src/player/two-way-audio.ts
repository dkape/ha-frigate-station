import type {
  PttState,
  TransportKind,
  TwoWayAudioSessionState,
} from "./types.js";

export type PttTrackBinder = (track: MediaStreamTrack | null) => Promise<void>;

/**
 * On-demand Push-to-Talk microphone capture session.
 * Enforces privacy invariants: getUserMedia is never called proactively,
 * secure context & WebRTC capability are checked, and all audio tracks are
 * deterministically stopped on stop(), transport switch, visibility loss, or dispose().
 */
export class TwoWayAudioSession {
  private supported = false;
  private transportKind: TransportKind | null = null;
  private pttState: PttState = "idle";
  private error: string | null = null;
  private activeStream: MediaStream | null = null;
  private sessionSeq = 0;
  private readonly binder?: PttTrackBinder;
  private readonly ensureWebRtc?: () => Promise<boolean>;
  private readonly onStateChange?: (state: TwoWayAudioSessionState) => void;

  constructor(
    opts: {
      supported?: boolean;
      transportKind?: TransportKind | null;
      binder?: PttTrackBinder;
      ensureWebRtc?: () => Promise<boolean>;
      onStateChange?: (state: TwoWayAudioSessionState) => void;
    } = {},
  ) {
    this.supported = Boolean(opts.supported);
    this.transportKind = opts.transportKind ?? null;
    this.binder = opts.binder;
    this.ensureWebRtc = opts.ensureWebRtc;
    this.onStateChange = opts.onStateChange;
  }

  setSupported(supported: boolean): void {
    this.supported = supported;
    if (!supported && (this.activeStream || this.pttState === "acquiring" || this.pttState === "transmitting")) {
      void this.stop();
      return;
    }
    this.emitState();
  }

  setTransportKind(kind: TransportKind | null): void {
    this.transportKind = kind;
    if (
      kind !== "webrtc" &&
      (this.activeStream || this.pttState === "acquiring" || this.pttState === "transmitting")
    ) {
      void this.stop();
      return;
    }
    this.emitState();
  }

  isSecureContextOk(): boolean {
    return typeof window === "undefined" || window.isSecureContext !== false;
  }

  hasGetUserMedia(): boolean {
    return (
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices) &&
      typeof navigator.mediaDevices.getUserMedia === "function"
    );
  }

  canTransmit(): boolean {
    return this.supported && this.isSecureContextOk() && this.hasGetUserMedia();
  }

  getDisabledReason(): string | null {
    if (!this.supported) {
      return "Sprechfunk nicht unterstützt";
    }
    if (!this.isSecureContextOk()) {
      return "HTTPS erforderlich für 2-Wege-Audio";
    }
    if (!this.hasGetUserMedia()) {
      return "Mikrofon-API nicht verfügbar";
    }
    return null;
  }

  getState(): TwoWayAudioSessionState {
    return {
      supported: this.supported,
      pttState: this.pttState,
      error: this.error,
      active: this.pttState === "transmitting",
    };
  }

  async start(): Promise<boolean> {
    if (this.pttState === "transmitting" || this.pttState === "acquiring") {
      return true;
    }

    const disabledReason = this.getDisabledReason();
    if (disabledReason !== null) {
      this.pttState = "error";
      this.error = disabledReason;
      this.emitState();
      return false;
    }

    const seq = ++this.sessionSeq;
    this.pttState = "acquiring";
    this.error = null;
    this.emitState();

    const needsWebRtc =
      (this.transportKind !== null || Boolean(this.ensureWebRtc)) &&
      this.transportKind !== "webrtc";
    if (needsWebRtc) {
      if (!this.ensureWebRtc) {
        if (seq === this.sessionSeq) {
          this.pttState = "error";
          this.error = "2-Wege-Audio erfordert eine aktive WebRTC-Verbindung.";
          this.emitState();
        }
        return false;
      }
      try {
        const upgraded = await this.ensureWebRtc();
        if (seq !== this.sessionSeq) {
          return false;
        }
        if (!upgraded) {
          this.pttState = "error";
          this.error = "WebRTC-Verbindung für 2-Wege-Audio fehlgeschlagen.";
          this.emitState();
          return false;
        }
      } catch (err) {
        if (seq !== this.sessionSeq) {
          return false;
        }
        this.pttState = "error";
        this.error =
          err instanceof Error ? err.message : "WebRTC-Upgrade für 2-Wege-Audio fehlgeschlagen.";
        this.emitState();
        return false;
      }
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      if (seq !== this.sessionSeq) {
        stopStreamTracks(stream);
        return false;
      }

      this.activeStream = stream;
      const [audioTrack] = stream.getAudioTracks();
      if (!audioTrack) {
        await this.stopTracksOnly();
        if (seq === this.sessionSeq) {
          this.pttState = "error";
          this.error = "Kein Audio-Track vom Mikrofon erhalten.";
          this.emitState();
        }
        return false;
      }

      if (this.binder) {
        await this.binder(audioTrack);
        if (seq !== this.sessionSeq) {
          await this.stopTracksOnly();
          try {
            await this.binder(null);
          } catch {
            // Ignore cleanup errors
          }
          return false;
        }
      }

      this.pttState = "transmitting";
      this.error = null;
      this.emitState();
      return true;
    } catch (err) {
      await this.stopTracksOnly();
      if (seq !== this.sessionSeq) {
        return false;
      }
      this.pttState = "error";
      this.error =
        err instanceof Error ? err.message : "Mikrofon konnte nicht aktiviert werden.";
      this.emitState();
      return false;
    }
  }

  async stop(): Promise<void> {
    this.sessionSeq += 1;
    await this.stopTracksOnly();
    if (this.binder) {
      try {
        await this.binder(null);
      } catch {
        // Ignore detachment errors during cleanup
      }
    }
    this.pttState = "idle";
    this.error = null;
    this.emitState();
  }

  async toggle(): Promise<boolean> {
    if (this.pttState === "acquiring" || this.pttState === "transmitting") {
      await this.stop();
      return false;
    }
    return this.start();
  }

  dispose(): void {
    void this.stop();
  }

  private async stopTracksOnly(): Promise<void> {
    if (!this.activeStream) {
      return;
    }
    stopStreamTracks(this.activeStream);
    this.activeStream = null;
  }

  private emitState(): void {
    this.onStateChange?.(this.getState());
  }
}

function stopStreamTracks(stream: MediaStream): void {
  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch {
      // Ignore already-stopped tracks
    }
  }
}
