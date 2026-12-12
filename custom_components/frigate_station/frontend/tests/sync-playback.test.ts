import { describe, expect, it } from "vitest";
import {
  computeDriftCorrection,
  computeVodWindow,
  createInitialSyncPlaybackState,
  findNextSegmentStart,
  hasSegmentAt,
  isTimestampInsideVodWindow,
  reduceReturnToLive,
  reduceSeek,
  selectSyncLeaderCamera,
  shouldAutoReturnToLive,
} from "../src/state/sync-playback.js";
import type { CameraMetadata, RecordingSegment } from "../src/types.js";

function makeCamera(name: string, recordEnabled = true): CameraMetadata {
  return {
    name,
    enabled: true,
    detect_enabled: true,
    record_enabled: recordEnabled,
    snapshots_enabled: true,
    audio_enabled: false,
    zones: [],
    objects_track: ["person"],
    ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
    camera_fps: 20,
    detection_fps: 5,
  };
}

describe("sync-playback state helpers", () => {
  it("computes 30-minute sliding VOD windows clamped to nowSec with >= 60s span", () => {
    const now = 1_765_290_000;
    expect(computeVodWindow(now - 1500, now)).toEqual({
      start: now - 2100,
      end: now - 300,
    });
    // Near live edge clamps end to nowSec
    expect(computeVodWindow(now - 5, now)).toEqual({
      start: now - 605,
      end: now,
    });
    // Very small timestamps still produce a valid span
    expect(computeVodWindow(20, 40)).toEqual({
      start: 1,
      end: 40,
    });
  });

  it("checks in-window membership with 15s edge margin", () => {
    const win = { start: 1000, end: 2800 };
    expect(isTimestampInsideVodWindow(win, 1500)).toBe(true);
    expect(isTimestampInsideVodWindow(win, 1015)).toBe(true);
    expect(isTimestampInsideVodWindow(win, 1010)).toBe(false);
    expect(isTimestampInsideVodWindow(win, 2790)).toBe(false);
    expect(isTimestampInsideVodWindow(null, 1500)).toBe(false);
  });

  it("detects segment coverage with tolerance and finds next segment start", () => {
    const segs: RecordingSegment[] = [
      { id: "s1", start_time: 100, end_time: 200, duration: 100, motion: 1, objects: 0, events: 0 },
      { id: "s2", start_time: 400, end_time: 500, duration: 100, motion: 2, objects: 1, events: 1 },
    ];
    expect(hasSegmentAt(segs, 150)).toBe(true);
    expect(hasSegmentAt(segs, 96, 5)).toBe(true);
    expect(hasSegmentAt(segs, 300, 5)).toBe(false);
    expect(findNextSegmentStart(segs, 250)).toBe(400);
    expect(findNextSegmentStart(segs, 450)).toBeNull();
  });

  it("selects sync leader favoring preferred camera with recording, falling back to first active camera", () => {
    const cams = [makeCamera("cam_front", true), makeCamera("cam_carport", true)];
    const segMap: Record<string, RecordingSegment[]> = {
      cam_front: [],
      cam_carport: [
        { id: "c1", start_time: 900, end_time: 1100, duration: 200, motion: 3, objects: 1, events: 1 },
      ],
    };
    expect(selectSyncLeaderCamera(cams, segMap, 1000, "cam_front")).toBe("cam_carport");

    segMap.cam_front = [
      { id: "v1", start_time: 950, end_time: 1050, duration: 100, motion: 1, objects: 0, events: 0 },
    ];
    expect(selectSyncLeaderCamera(cams, segMap, 1000, "cam_front")).toBe("cam_front");
  });

  it("evaluates all three follower drift correction bands", () => {
    expect(computeDriftCorrection(1000.2, 1000.0, 1)).toEqual({
      action: "none",
      playbackRate: 1,
    });
    expect(computeDriftCorrection(1001.0, 1000.0, 2)).toEqual({
      action: "nudge",
      playbackRate: 2.1,
    });
    expect(computeDriftCorrection(999.0, 1000.0, 1)).toEqual({
      action: "nudge",
      playbackRate: 0.95,
    });
    expect(computeDriftCorrection(1003.5, 1000.0, 1)).toEqual({
      action: "resync",
      playbackRate: 1,
      targetTimestamp: 1003.5,
    });
  });

  it("freezes timeline bounds on seek, increments seekSeq, and resets cleanly on return to live", () => {
    const now = 1_765_290_000;
    const initial = createInitialSyncPlaybackState(now, 60);
    expect(initial.mode).toBe("live");
    expect(initial.coupled).toBe(true);
    expect(initial.windowEnd - initial.windowStart).toBe(3600);

    const sought = reduceSeek(initial, now - 1200, now, "cam_front");
    expect(sought.mode).toBe("vod");
    expect(sought.seekSeq).toBe(1);
    expect(sought.anchorTimestamp).toBe(now - 1200);
    expect(sought.windowEnd).toBe(now);
    expect(sought.vodWindow).not.toBeNull();
    expect(sought.leaderCamera).toBe("cam_front");

    expect(shouldAutoReturnToLive(now - 1, now)).toBe(true);
    expect(shouldAutoReturnToLive(now - 10, now)).toBe(false);

    const live = reduceReturnToLive(sought, now + 30, 60);
    expect(live.mode).toBe("live");
    expect(live.paused).toBe(false);
    expect(live.playbackRate).toBe(1);
    expect(live.vodWindow).toBeNull();
    expect(live.windowEnd).toBe(now + 30);
  });
});
