import { describe, expect, it } from "vitest";
import type { FrigateEvent } from "../src/types.js";
import {
  clampTimestamp,
  computeTimeTicks,
  findEventAtTimestamp,
  timestampToX,
  xToTimestamp,
} from "../src/utils/timeline-math.js";

describe("timeline math", () => {
  it("roundtrips timestamps and x coordinates cleanly", () => {
    const start = 1_700_000_000;
    const end = start + 3600;
    const width = 900;

    const midTs = start + 1800;
    const x = timestampToX(midTs, start, end, width);
    expect(x).toBeCloseTo(450, 5);
    expect(xToTimestamp(x, start, end, width)).toBeCloseTo(midTs, 5);
  });

  it("clamps timestamps inside window bounds", () => {
    expect(clampTimestamp(50, 100, 200)).toBe(100);
    expect(clampTimestamp(250, 100, 200)).toBe(200);
    expect(clampTimestamp(150, 100, 200)).toBe(150);
  });

  it("finds overlapping or nearest event within tolerance", () => {
    const events: FrigateEvent[] = [
      {
        id: "ev1",
        camera: "cam_front",
        label: "person",
        sub_label: "Alice",
        score: 0.94,
        top_score: 0.95,
        start_time: 1000,
        end_time: 1020,
        has_clip: true,
        has_snapshot: true,
        retain_indefinitely: false,
        zones: ["einfahrt"],
        description: null,
      },
    ];

    expect(findEventAtTimestamp(events, 1010)?.id).toBe("ev1");
    expect(findEventAtTimestamp(events, 1025, 10)?.id).toBe("ev1");
    expect(findEventAtTimestamp(events, 1200, 10)).toBeNull();
  });

  it("computes evenly spaced ticks across zoom windows", () => {
    const start = 0;
    const end = 3600;
    const ticks = computeTimeTicks(start, end, 60);
    expect(ticks).toEqual([0, 600, 1200, 1800, 2400, 3000, 3600]);
  });
});
