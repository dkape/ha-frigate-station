import type {
  PlaybackRateOption,
  VodPlaybackStatus,
  VodSessionWindow,
} from "../types.js";
import {
  FALLBACK_ORDER,
  type PlayerMetrics,
  type PlayerState,
  type PttState,
  type TransportKind,
} from "./types.js";

export function createInitialMetrics(): PlayerMetrics {
  return {
    firstFrameMs: null,
    reconnectAttempt: 0,
    nextRetryDelayMs: null,
    nextRetryAtMs: null,
    hasAudioTrack: false,
    twoWayAudioSupported: false,
    audioCodec: null,
    lastErrorCode: null,
    lastErrorMessage: null,
    activeStreamName: null,
    tokenExpiresAtMs: null,
  };
}

export function createInitialPlayerState(): PlayerState {
  return {
    phase: "idle",
    activeTransport: null,
    attemptedTransports: [],
    muted: true,
    pttState: "idle",
    pttError: null,
    snapshotSrc: null,
    vodStatus: "idle",
    vodWindow: null,
    vodPaused: false,
    vodPlaybackRate: 1,
    vodGapReason: null,
    metrics: createInitialMetrics(),
  };
}

/**
 * Select mainstream for focused single-tile view or _sub stream for multi-tile grids.
 */
export function selectStreamName(
  cameraName: string,
  go2rtcStreams: readonly string[],
  preferMainstream: boolean,
): string {
  if (!preferMainstream) {
    const subStream = `${cameraName}_sub`;
    if (go2rtcStreams.includes(subStream)) {
      return subStream;
    }
  }
  return cameraName;
}

export interface FallbackSelectionOptions {
  mseSupported: boolean;
  recordEnabled: boolean;
  attempted?: readonly TransportKind[];
  allowedTransports?: readonly TransportKind[];
}

/**
 * Return the next eligible transport in the cascade WebRTC -> MSE -> HLS -> Snapshot,
 * skipping MSE when unsupported by browser or HLS when recordings are disabled.
 */
export function getNextFallbackTransport(
  current: TransportKind | null,
  opts: FallbackSelectionOptions,
): TransportKind | null {
  const order = opts.allowedTransports ?? FALLBACK_ORDER;
  const startIndex = current === null ? 0 : order.indexOf(current) + 1;
  const attemptedSet = new Set(opts.attempted ?? []);
  for (let i = Math.max(0, startIndex); i < order.length; i += 1) {
    const candidate = order[i];
    if (attemptedSet.has(candidate)) {
      continue;
    }
    if (candidate === "mse" && !opts.mseSupported) {
      continue;
    }
    if (candidate === "hls" && !opts.recordEnabled) {
      continue;
    }
    return candidate;
  }
  return null;
}

export type PlayerFsmEvent =
  | { type: "CONNECTING"; transport: TransportKind; streamName: string }
  | {
      type: "FIRST_FRAME";
      transport: TransportKind;
      firstFrameMs: number;
      hasAudioTrack?: boolean;
      twoWayAudioSupported?: boolean;
      audioCodec?: string | null;
      tokenExpiresAtMs?: number | null;
    }
  | { type: "SNAPSHOT_FRAME"; src: string; tokenExpiresAtMs?: number | null }
  | {
      type: "RECONNECTING";
      errorCode: string;
      errorMessage: string;
      attempt: number;
      delayMs: number;
      nowMs: number;
    }
  | { type: "OFFLINE"; errorCode?: string | null; errorMessage?: string | null }
  | { type: "PAUSED_HIDDEN" }
  | { type: "PLAYBACK_CLIP" }
  | {
      type: "VOD_LOADING";
      cameraName: string;
      window: VodSessionWindow | null;
      paused: boolean;
      playbackRate: PlaybackRateOption;
    }
  | {
      type: "VOD_READY";
      window: VodSessionWindow | null;
      paused: boolean;
      playbackRate: PlaybackRateOption;
      tokenExpiresAtMs?: number | null;
    }
  | {
      type: "VOD_STATE_CHANGED";
      vodStatus: VodPlaybackStatus;
      paused?: boolean;
      playbackRate?: PlaybackRateOption;
      vodGapReason?: string | null;
      errorCode?: string | null;
      errorMessage?: string | null;
    }
  | { type: "SET_MUTED"; muted: boolean }
  | { type: "SET_PTT"; pttState: PttState; pttError?: string | null }
  | { type: "TOKEN_REFRESHED"; tokenExpiresAtMs: number | null }
  | {
      type: "CAPABILITIES_UPDATED";
      hasAudioTrack: boolean;
      twoWayAudioSupported: boolean;
      audioCodec: string | null;
      tokenExpiresAtMs?: number | null;
    }
  | { type: "RESET_ATTEMPTS" }
  | { type: "DISPOSE" };

export function reducePlayerState(
  state: PlayerState,
  event: PlayerFsmEvent,
): PlayerState {
  if (state.phase === "disposed" && event.type !== "DISPOSE") {
    return state;
  }

  switch (event.type) {
    case "CONNECTING": {
      const attempted = state.attemptedTransports.includes(event.transport)
        ? state.attemptedTransports
        : [...state.attemptedTransports, event.transport];
      return {
        ...state,
        phase: "connecting",
        activeTransport: event.transport,
        attemptedTransports: attempted,
        vodStatus: "idle",
        vodWindow: null,
        vodPaused: false,
        vodPlaybackRate: 1,
        vodGapReason: null,
        metrics: {
          ...state.metrics,
          activeStreamName: event.streamName,
          nextRetryDelayMs: null,
          nextRetryAtMs: null,
        },
      };
    }

    case "FIRST_FRAME": {
      const nextPhase =
        event.transport === "snapshot" ? "degraded_snapshot" : "playing";
      return {
        ...state,
        phase: nextPhase,
        activeTransport: event.transport,
        metrics: {
          ...state.metrics,
          firstFrameMs: event.firstFrameMs,
          hasAudioTrack: event.hasAudioTrack ?? state.metrics.hasAudioTrack,
          twoWayAudioSupported:
            event.twoWayAudioSupported ?? state.metrics.twoWayAudioSupported,
          audioCodec:
            event.audioCodec !== undefined
              ? event.audioCodec
              : state.metrics.audioCodec,
          tokenExpiresAtMs:
            event.tokenExpiresAtMs !== undefined
              ? event.tokenExpiresAtMs
              : state.metrics.tokenExpiresAtMs,
          lastErrorCode: null,
          lastErrorMessage: null,
          nextRetryDelayMs: null,
          nextRetryAtMs: null,
        },
      };
    }

    case "SNAPSHOT_FRAME":
      return {
        ...state,
        phase: "degraded_snapshot",
        activeTransport: "snapshot",
        snapshotSrc: event.src,
        metrics: {
          ...state.metrics,
          tokenExpiresAtMs:
            event.tokenExpiresAtMs !== undefined
              ? event.tokenExpiresAtMs
              : state.metrics.tokenExpiresAtMs,
          lastErrorCode: null,
          lastErrorMessage: null,
        },
      };

    case "RECONNECTING":
      return {
        ...state,
        phase: "reconnecting",
        metrics: {
          ...state.metrics,
          reconnectAttempt: event.attempt,
          nextRetryDelayMs: event.delayMs,
          nextRetryAtMs: event.nowMs + event.delayMs,
          lastErrorCode: event.errorCode,
          lastErrorMessage: event.errorMessage,
        },
      };

    case "OFFLINE":
      return {
        ...state,
        phase: "offline",
        activeTransport: null,
        attemptedTransports: [],
        vodStatus: "idle",
        vodWindow: null,
        vodPaused: false,
        vodPlaybackRate: 1,
        vodGapReason: null,
        metrics: {
          ...state.metrics,
          nextRetryDelayMs: null,
          nextRetryAtMs: null,
          lastErrorCode:
            event.errorCode !== undefined
              ? event.errorCode
              : state.metrics.lastErrorCode,
          lastErrorMessage:
            event.errorMessage !== undefined
              ? event.errorMessage
              : state.metrics.lastErrorMessage,
        },
      };

    case "PAUSED_HIDDEN":
      return {
        ...state,
        phase: "paused_hidden",
        activeTransport: null,
      };

    case "PLAYBACK_CLIP":
      return {
        ...state,
        phase: "playback_clip",
        activeTransport: null,
        vodStatus: "idle",
        vodWindow: null,
        vodPaused: false,
        vodPlaybackRate: 1,
        vodGapReason: null,
      };

    case "VOD_LOADING":
      return {
        ...state,
        phase: "playback_vod",
        activeTransport: "hls",
        vodStatus: "loading",
        vodWindow: event.window,
        vodPaused: event.paused,
        vodPlaybackRate: event.playbackRate,
        vodGapReason: null,
        metrics: {
          ...state.metrics,
          activeStreamName: event.cameraName,
          lastErrorCode: null,
          lastErrorMessage: null,
          nextRetryDelayMs: null,
          nextRetryAtMs: null,
        },
      };

    case "VOD_READY":
      return {
        ...state,
        phase: "playback_vod",
        activeTransport: "hls",
        vodStatus: event.paused ? "paused" : "playing",
        vodWindow: event.window,
        vodPaused: event.paused,
        vodPlaybackRate: event.playbackRate,
        vodGapReason: null,
        metrics: {
          ...state.metrics,
          tokenExpiresAtMs:
            event.tokenExpiresAtMs !== undefined
              ? event.tokenExpiresAtMs
              : state.metrics.tokenExpiresAtMs,
          lastErrorCode: null,
          lastErrorMessage: null,
        },
      };

    case "VOD_STATE_CHANGED":
      return {
        ...state,
        phase: "playback_vod",
        activeTransport: "hls",
        vodStatus: event.vodStatus,
        vodPaused: event.paused ?? state.vodPaused,
        vodPlaybackRate: event.playbackRate ?? state.vodPlaybackRate,
        vodGapReason:
          event.vodGapReason !== undefined ? event.vodGapReason : state.vodGapReason,
        metrics: {
          ...state.metrics,
          lastErrorCode:
            event.errorCode !== undefined
              ? event.errorCode
              : state.metrics.lastErrorCode,
          lastErrorMessage:
            event.errorMessage !== undefined
              ? event.errorMessage
              : state.metrics.lastErrorMessage,
        },
      };

    case "SET_MUTED":
      return {
        ...state,
        muted: event.muted,
      };

    case "SET_PTT":
      return {
        ...state,
        pttState: event.pttState,
        pttError: event.pttError ?? null,
      };

    case "TOKEN_REFRESHED":
      return {
        ...state,
        metrics: {
          ...state.metrics,
          tokenExpiresAtMs: event.tokenExpiresAtMs,
        },
      };

    case "CAPABILITIES_UPDATED":
      return {
        ...state,
        metrics: {
          ...state.metrics,
          hasAudioTrack: event.hasAudioTrack,
          twoWayAudioSupported: event.twoWayAudioSupported,
          audioCodec: event.audioCodec,
          tokenExpiresAtMs:
            event.tokenExpiresAtMs !== undefined
              ? event.tokenExpiresAtMs
              : state.metrics.tokenExpiresAtMs,
        },
      };

    case "RESET_ATTEMPTS":
      return {
        ...state,
        attemptedTransports: [],
        metrics: {
          ...state.metrics,
          reconnectAttempt: 0,
          nextRetryDelayMs: null,
          nextRetryAtMs: null,
        },
      };

    case "DISPOSE":
      return {
        ...state,
        phase: "disposed",
        activeTransport: null,
        vodStatus: "idle",
        vodWindow: null,
        vodPaused: false,
        vodPlaybackRate: 1,
        vodGapReason: null,
        pttState: "idle",
        pttError: null,
      };
  }
}
