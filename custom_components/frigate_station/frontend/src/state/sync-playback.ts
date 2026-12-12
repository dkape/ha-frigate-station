import type {
  CameraMetadata,
  PanelPlaybackMode,
  PlaybackRateOption,
  RecordingSegment,
  VodSessionWindow,
  ZoomWindowMinutes,
} from "../types.js";
import { ZOOM_WINDOWS_SEC, clampTimestamp } from "../utils/timeline-math.js";

export interface SyncPlaybackState {
  mode: PanelPlaybackMode;
  coupled: boolean;
  anchorTimestamp: number;
  paused: boolean;
  playbackRate: PlaybackRateOption;
  scrubbing: boolean;
  windowStart: number;
  windowEnd: number;
  vodWindow: VodSessionWindow | null;
  seekSeq: number;
  leaderCamera: string | null;
}

export interface DriftCorrectionResult {
  action: "none" | "nudge" | "resync";
  playbackRate: number;
  targetTimestamp?: number;
}

/** Create initial live synchronized playback state for the given timestamp and zoom span. */
export function createInitialSyncPlaybackState(
  nowSec: number,
  zoomMinutes: ZoomWindowMinutes,
): SyncPlaybackState {
  const safeNow = Math.max(1, Math.floor(nowSec));
  const span = ZOOM_WINDOWS_SEC[zoomMinutes] ?? 3600;
  return {
    mode: "live",
    coupled: true,
    anchorTimestamp: safeNow,
    paused: false,
    playbackRate: 1,
    scrubbing: false,
    windowStart: Math.max(0, safeNow - span),
    windowEnd: safeNow,
    vodWindow: null,
    seekSeq: 0,
    leaderCamera: null,
  };
}

/**
 * Compute a 30-minute sliding VOD window [T - 600s, min(nowSec, T + 1200s)]
 * with at least a 60s span so Frigate VOD playlists remain valid near the live edge.
 */
export function computeVodWindow(
  targetTimestamp: number,
  nowSec: number,
): VodSessionWindow {
  const safeNow = Math.max(2, Math.floor(nowSec));
  const target = Math.floor(targetTimestamp);
  let start = Math.max(1, target - 600);
  const end = Math.max(start + 1, Math.min(safeNow, target + 1200));
  if (end - start < 60) {
    start = Math.max(1, end - 60);
  }
  return { start, end: Math.max(start + 1, end) };
}

/** Return true if targetTimestamp lies inside the loaded VOD window with edge margin. */
export function isTimestampInsideVodWindow(
  window: VodSessionWindow | null,
  targetTimestamp: number,
  marginSec = 15,
): boolean {
  if (!window) return false;
  if (window.end - window.start <= marginSec * 2) {
    return targetTimestamp >= window.start && targetTimestamp <= window.end;
  }
  return (
    targetTimestamp >= window.start + marginSec &&
    targetTimestamp <= window.end - marginSec
  );
}

/** Return true when a camera has a recording segment covering timestamp within toleranceSec. */
export function hasSegmentAt(
  segments: readonly RecordingSegment[] | undefined,
  timestamp: number,
  toleranceSec = 5,
): boolean {
  if (!segments || segments.length === 0) return false;
  for (const seg of segments) {
    if (
      timestamp >= seg.start_time - toleranceSec &&
      timestamp <= seg.end_time + toleranceSec
    ) {
      return true;
    }
  }
  return false;
}

/** Find the earliest segment start >= timestamp, or null if none exists. */
export function findNextSegmentStart(
  segments: readonly RecordingSegment[] | undefined,
  timestamp: number,
): number | null {
  if (!segments || segments.length === 0) return null;
  let best: number | null = null;
  for (const seg of segments) {
    if (seg.start_time >= timestamp && (best === null || seg.start_time < best)) {
      best = seg.start_time;
    }
  }
  return best;
}

/**
 * Choose the sync clock leader: preferred camera if it has a recording at timestamp
 * (and record_enabled), otherwise the first visible camera with a recording, or preferredCamera.
 */
export function selectSyncLeaderCamera(
  visibleCameras: readonly CameraMetadata[],
  segmentsByCamera: Record<string, RecordingSegment[]>,
  timestamp: number,
  preferredCamera: string | null,
): string | null {
  if (visibleCameras.length === 0) return preferredCamera;

  if (preferredCamera) {
    const preferred = visibleCameras.find((c) => c.name === preferredCamera);
    if (
      preferred &&
      preferred.record_enabled &&
      hasSegmentAt(segmentsByCamera[preferred.name], timestamp)
    ) {
      return preferred.name;
    }
  }

  for (const cam of visibleCameras) {
    if (cam.record_enabled && hasSegmentAt(segmentsByCamera[cam.name], timestamp)) {
      return cam.name;
    }
  }

  return preferredCamera ?? visibleCameras[0].name;
}

/**
 * Compute follower clock drift correction against the master playhead:
 * - |drift| <= 0.4s: no change
 * - 0.4s < |drift| <= 2.0s: subtle playbackRate nudge (x0.95 / x1.05)
 * - |drift| > 2.0s: hard seek resync
 */
export function computeDriftCorrection(
  masterTimestamp: number,
  followerTimestamp: number,
  baseRate: PlaybackRateOption,
): DriftCorrectionResult {
  const drift = masterTimestamp - followerTimestamp;
  const absDrift = Math.abs(drift);
  if (absDrift <= 0.4) {
    return { action: "none", playbackRate: baseRate };
  }
  if (absDrift <= 2.0) {
    const factor = drift > 0 ? 1.05 : 0.95;
    return {
      action: "nudge",
      playbackRate: Number((baseRate * factor).toFixed(3)),
    };
  }
  return {
    action: "resync",
    playbackRate: baseRate,
    targetTimestamp: masterTimestamp,
  };
}

/** Return true once playback reaches the live edge threshold. */
export function shouldAutoReturnToLive(
  timestamp: number,
  nowSec: number,
  thresholdSec = 2,
): boolean {
  return timestamp >= Math.floor(nowSec) - thresholdSec;
}

/** Transition playback state on an explicit user seek (freezes sliding timeline bounds). */
export function reduceSeek(
  state: SyncPlaybackState,
  targetTimestamp: number,
  nowSec: number,
  leaderCamera: string | null,
): SyncPlaybackState {
  const safeNow = Math.max(2, Math.floor(nowSec));
  const span = Math.max(60, state.windowEnd - state.windowStart || 3600);
  const windowStart =
    state.mode === "live" && !state.scrubbing
      ? Math.max(0, safeNow - span)
      : state.windowStart;
  const windowEnd =
    state.mode === "live" && !state.scrubbing ? safeNow : state.windowEnd;
  const clampedTarget = clampTimestamp(targetTimestamp, windowStart, windowEnd);
  const vodWindow = isTimestampInsideVodWindow(state.vodWindow, clampedTarget)
    ? state.vodWindow
    : computeVodWindow(clampedTarget, safeNow);

  return {
    ...state,
    mode: "vod",
    anchorTimestamp: clampedTarget,
    scrubbing: false,
    windowStart,
    windowEnd,
    vodWindow,
    seekSeq: state.seekSeq + 1,
    leaderCamera: leaderCamera ?? state.leaderCamera,
  };
}

/** Reset synchronized playback state back to Live with fresh sliding window bounds. */
export function reduceReturnToLive(
  state: SyncPlaybackState,
  nowSec: number,
  zoomMinutes: ZoomWindowMinutes,
): SyncPlaybackState {
  const safeNow = Math.max(1, Math.floor(nowSec));
  const span = ZOOM_WINDOWS_SEC[zoomMinutes] ?? 3600;
  return {
    ...state,
    mode: "live",
    anchorTimestamp: safeNow,
    paused: false,
    playbackRate: 1,
    scrubbing: false,
    windowStart: Math.max(0, safeNow - span),
    windowEnd: safeNow,
    vodWindow: null,
    seekSeq: state.seekSeq + 1,
  };
}
