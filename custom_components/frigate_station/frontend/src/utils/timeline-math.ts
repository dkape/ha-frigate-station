import type { FrigateEvent, ZoomWindowMinutes } from "../types.js";

export const ZOOM_WINDOWS_SEC: Record<ZoomWindowMinutes, number> = {
  15: 15 * 60,
  60: 60 * 60,
  360: 6 * 60 * 60,
  1440: 24 * 60 * 60,
};

/** Clamp a timestamp cleanly into [windowStart, windowEnd]. */
export function clampTimestamp(
  timestamp: number,
  windowStart: number,
  windowEnd: number,
): number {
  if (windowEnd <= windowStart) {
    return windowStart;
  }
  return Math.min(windowEnd, Math.max(windowStart, timestamp));
}

/** Map a Unix timestamp (seconds) onto an X pixel coordinate inside [0, width]. */
export function timestampToX(
  timestamp: number,
  windowStart: number,
  windowEnd: number,
  width: number,
): number {
  if (width <= 0 || windowEnd <= windowStart) {
    return 0;
  }
  const ratio = (timestamp - windowStart) / (windowEnd - windowStart);
  return Math.min(width, Math.max(0, ratio * width));
}

/** Map an X pixel coordinate inside [0, width] onto a Unix timestamp (seconds). */
export function xToTimestamp(
  x: number,
  windowStart: number,
  windowEnd: number,
  width: number,
): number {
  if (width <= 0 || windowEnd <= windowStart) {
    return windowStart;
  }
  const clampedX = Math.min(width, Math.max(0, x));
  const ratio = clampedX / width;
  return windowStart + ratio * (windowEnd - windowStart);
}

/** Find the most relevant Frigate event overlapping or nearest to a seek timestamp. */
export function findEventAtTimestamp(
  events: readonly FrigateEvent[],
  timestamp: number,
  toleranceSec = 10,
): FrigateEvent | null {
  let best: FrigateEvent | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const ev of events) {
    const end = ev.end_time ?? ev.start_time + 10;
    if (timestamp >= ev.start_time && timestamp <= end) {
      return ev;
    }
    const dist = Math.min(
      Math.abs(timestamp - ev.start_time),
      Math.abs(timestamp - end),
    );
    if (dist <= toleranceSec && dist < bestDistance) {
      best = ev;
      bestDistance = dist;
    }
  }
  return best;
}

/** Generate evenly spaced Unix timestamps for timeline ruler ticks. */
export function computeTimeTicks(
  windowStart: number,
  windowEnd: number,
  zoomMinutes: ZoomWindowMinutes,
): number[] {
  if (windowEnd <= windowStart) {
    return [];
  }
  const stepSec =
    zoomMinutes <= 15
      ? 120
      : zoomMinutes <= 60
        ? 600
        : zoomMinutes <= 360
          ? 3600
          : 14400;

  const firstTick = Math.ceil(windowStart / stepSec) * stepSec;
  const ticks: number[] = [];
  for (let ts = firstTick; ts <= windowEnd; ts += stepSec) {
    ticks.push(ts);
  }
  return ticks;
}
