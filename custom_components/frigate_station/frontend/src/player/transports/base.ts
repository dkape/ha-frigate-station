import type { StreamUrlsResponse } from "../../types.js";
import type { PlayerDataSource, TransportKind } from "../types.js";

export interface TransportCallbacks {
  onFirstFrame: (info: {
    hasAudioTrack?: boolean;
    twoWayAudioSupported?: boolean;
    audioCodec?: string | null;
    tokenExpiresAtMs?: number | null;
  }) => void;
  onSnapshotFrame: (src: string, tokenExpiresAtMs?: number | null) => void;
  onError: (code: string, message: string, fatal?: boolean) => void;
  onDisconnected: (reason: string) => void;
  onTokenRefreshed: (urls: StreamUrlsResponse) => void;
}

export interface TransportTimingConfig {
  wsConnectTimeoutMs: number;
  firstFrameTimeoutMs: number;
  iceDisconnectedGraceMs: number;
  iceGatheringCapMs: number;
  stallTimeoutMs: number;
  snapshotIntervalFocusedMs: number;
  snapshotIntervalGridMs: number;
  tokenRefreshLeadMs: number;
}

export const DEFAULT_TRANSPORT_TIMINGS: TransportTimingConfig = {
  wsConnectTimeoutMs: 1500,
  firstFrameTimeoutMs: 3000,
  iceDisconnectedGraceMs: 2000,
  iceGatheringCapMs: 500,
  stallTimeoutMs: 5000,
  snapshotIntervalFocusedMs: 2000,
  snapshotIntervalGridMs: 3000,
  tokenRefreshLeadMs: 30_000,
};

export interface TransportStartContext {
  cameraName: string;
  streamName: string;
  videoEl: HTMLVideoElement | null;
  dataSource: PlayerDataSource;
  streamUrls: StreamUrlsResponse | null;
  fallbackSnapshotUrl: string | null;
  muted: boolean;
  focused: boolean;
  bbox: boolean;
  zones: boolean;
  recordEnabled: boolean;
  timings: TransportTimingConfig;
  callbacks: TransportCallbacks;
}

export interface MediaTransport {
  readonly kind: TransportKind;
  start(ctx: TransportStartContext): Promise<void>;
  stop(): void;
  setMuted?(muted: boolean): void;
  attachPttTrack?(track: MediaStreamTrack | null): Promise<void>;
}
