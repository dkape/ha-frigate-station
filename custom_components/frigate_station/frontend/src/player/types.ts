import type {
  PlaybackRateOption,
  StreamUrlsResponse,
  VodPlaybackStatus,
  VodSessionWindow,
  VodUrlResponse,
  WebRtcOfferResponse,
  ZoneDefinition,
} from "../types.js";

export type TransportKind = "webrtc" | "mse" | "hls" | "snapshot";

export const FALLBACK_ORDER: readonly TransportKind[] = [
  "webrtc",
  "mse",
  "hls",
  "snapshot",
];

export type PlayerPhase =
  | "idle"
  | "connecting"
  | "playing"
  | "reconnecting"
  | "degraded_snapshot"
  | "offline"
  | "playback_clip"
  | "playback_vod"
  | "paused_hidden"
  | "disposed";

export type PttState = "idle" | "acquiring" | "transmitting" | "error";

export interface PlayerMetrics {
  firstFrameMs: number | null;
  reconnectAttempt: number;
  nextRetryDelayMs: number | null;
  nextRetryAtMs: number | null;
  hasAudioTrack: boolean;
  twoWayAudioSupported: boolean;
  audioCodec: string | null;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  activeStreamName: string | null;
  tokenExpiresAtMs: number | null;
}

export interface VodStartOptions {
  cameraName: string;
  timestamp: number;
  paused: boolean;
  playbackRate: PlaybackRateOption;
  hasRecording: boolean;
  recordEnabled: boolean;
  seekSeq?: number;
}

export interface PlayerState {
  phase: PlayerPhase;
  activeTransport: TransportKind | null;
  attemptedTransports: TransportKind[];
  muted: boolean;
  pttState: PttState;
  pttError: string | null;
  snapshotSrc: string | null;
  vodStatus: VodPlaybackStatus;
  vodWindow: VodSessionWindow | null;
  vodPaused: boolean;
  vodPlaybackRate: PlaybackRateOption;
  vodGapReason: string | null;
  metrics: PlayerMetrics;
}

export type PlayerCommand =
  | { type: "START"; stream: string; preferMainstream: boolean }
  | { type: "RECONNECT"; resetToPrimary?: boolean }
  | { type: "SET_MUTED"; muted: boolean }
  | { type: "SET_VISIBILITY"; visible: boolean }
  | { type: "SET_PLAYBACK_EVENT"; active: boolean }
  | { type: "FORCE_OFFLINE_SNAPSHOT" }
  | { type: "CAMERA_HEALTH_CHANGED"; enabled: boolean; cameraFps: number }
  | { type: "DISPOSE" };

export interface PlayerDataSource {
  getStreamUrls(stream: string, camera?: string): Promise<StreamUrlsResponse>;
  sendWebRtcOffer(stream: string, sdp: string): Promise<WebRtcOfferResponse>;
  getVodUrl(camera: string, start: number, end: number): Promise<VodUrlResponse>;
}

/** Structural contract prepared for TA 3/4 two-way audio UX. */
export interface TwoWayAudioSessionState {
  supported: boolean;
  pttState: PttState;
  error: string | null;
  active: boolean;
}

/** Structural contract prepared for TA 3/4 SVG zone overlay interactivity. */
export interface ZoneOverlaySlotProps {
  zones: ZoneDefinition[];
  activeZone: string | null;
  visible: boolean;
}
