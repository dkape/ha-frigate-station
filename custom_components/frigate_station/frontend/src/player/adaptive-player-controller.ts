import type { ReactiveController, ReactiveControllerHost } from "lit";
import {
  AdaptivePlayerEngine,
  type AdaptivePlayerEngineOptions,
  type PlayerStartOptions,
} from "./adaptive-player-engine.js";
import type { PlaybackRateOption } from "../types.js";
import type { TwoWayAudioSession } from "./two-way-audio.js";
import type { PlayerState, VodStartOptions } from "./types.js";

/**
 * Lit ReactiveController binding AdaptivePlayerEngine lifecycle to a host element
 * (visibilitychange, online/offline recovery, IntersectionObserver, and disposal).
 */
export class AdaptivePlayerController implements ReactiveController {
  private readonly host: ReactiveControllerHost & HTMLElement;
  private readonly engine: AdaptivePlayerEngine;
  private unsubscribe: (() => void) | null = null;
  private intersectionObserver: IntersectionObserver | null = null;

  private readonly onVisibilityChange = (): void => {
    const visible = document.visibilityState !== "hidden";
    if (!visible) {
      void this.engine.stopPtt();
    }
    this.engine.setVisibility(visible);
  };

  private readonly onWindowOnline = (): void => {
    this.engine.onNetworkOnline();
  };

  constructor(
    host: ReactiveControllerHost & HTMLElement,
    opts: AdaptivePlayerEngineOptions,
  ) {
    this.host = host;
    this.engine = new AdaptivePlayerEngine(opts);
    this.host.addController(this);
  }

  get state(): PlayerState {
    return this.engine.getState();
  }

  get twoWayAudio(): TwoWayAudioSession {
    return this.engine.getTwoWayAudioSession();
  }

  hostConnected(): void {
    this.unsubscribe = this.engine.subscribe(() => {
      this.host.requestUpdate();
    });

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.onVisibilityChange);
      this.engine.setVisibility(document.visibilityState !== "hidden");
    }
    if (typeof window !== "undefined") {
      window.addEventListener("online", this.onWindowOnline);
    }
    if (typeof IntersectionObserver !== "undefined") {
      this.intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            this.engine.setInViewport(entry.isIntersecting);
          }
        },
        { threshold: 0.05 },
      );
      this.intersectionObserver.observe(this.host);
    }
  }

  hostDisconnected(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;

    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.onVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("online", this.onWindowOnline);
    }
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }
    this.engine.dispose();
  }

  attachVideoElement(videoEl: HTMLVideoElement | null): void {
    this.engine.attachVideoElement(videoEl);
  }

  start(opts: PlayerStartOptions): void {
    this.engine.start(opts);
  }

  reconnect(resetToPrimary = true): void {
    this.engine.reconnect(resetToPrimary);
  }

  setMuted(muted: boolean): void {
    this.engine.setMuted(muted);
  }

  setPlaybackEvent(active: boolean): void {
    this.engine.setPlaybackEvent(active);
  }

  startPtt(): Promise<boolean> {
    return this.engine.startPtt();
  }

  stopPtt(): Promise<void> {
    return this.engine.stopPtt();
  }

  togglePtt(): Promise<boolean> {
    return this.engine.togglePtt();
  }

  forceOfflineSnapshot(): void {
    this.engine.forceOfflineSnapshot();
  }

  updateCameraHealth(
    enabled: boolean,
    cameraFps: number,
    recordEnabled: boolean,
  ): void {
    this.engine.updateCameraHealth(enabled, cameraFps, recordEnabled);
  }

  startVod(opts: VodStartOptions): void {
    this.engine.startVod(opts);
  }

  seekVod(
    timestamp: number,
    hasRecording: boolean,
    recordEnabled: boolean,
  ): void {
    this.engine.seekVod(timestamp, hasRecording, recordEnabled);
  }

  setVodPaused(paused: boolean): void {
    this.engine.setVodPaused(paused);
  }

  setVodPlaybackRate(rate: PlaybackRateOption): void {
    this.engine.setVodPlaybackRate(rate);
  }

  syncVodClock(masterTimestamp: number, baseRate: PlaybackRateOption): void {
    this.engine.syncVodClock(masterTimestamp, baseRate);
  }

  exitVodToLive(): void {
    this.engine.exitVodToLive();
  }
}
