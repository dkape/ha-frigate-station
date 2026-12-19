import { describe, expect, it } from "vitest";
import {
  AI_BADGE_TTL_MS,
  createInitialLivePanelState,
  MAX_AI_BADGES_PER_CAMERA,
  pruneExpiredAiBadges,
  reduceWsPushMessage,
  type LivePanelState,
} from "../src/state/live-push-reducer.js";
import type { FrigateConfigResponse } from "../src/types.js";

function makeConfig(): FrigateConfigResponse {
  return {
    version: "0.14.0",
    operation_mode: "mqtt",
    mqtt_connected: true,
    go2rtc_streams: ["cam_front", "cam_carport"],
    labels: ["person", "car"],
    zones: ["einfahrt"],
    birdseye: {
      enabled: true,
      mode: "objects",
      restream: false,
      width: 1280,
      height: 720,
    },
    cameras: [
      {
        name: "cam_front",
        enabled: true,
        detect_enabled: true,
        record_enabled: true,
        snapshots_enabled: true,
        audio_enabled: false,
        review_alerts_enabled: true,
        review_detections_enabled: true,
        motion_enabled: true,
        zones: ["einfahrt"],
        objects_track: ["person", "car"],
        ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
        camera_fps: 15,
        detection_fps: 5,
      },
      {
        name: "cam_carport",
        enabled: true,
        detect_enabled: true,
        record_enabled: true,
        snapshots_enabled: true,
        audio_enabled: true,
        review_alerts_enabled: true,
        review_detections_enabled: true,
        motion_enabled: true,
        zones: [],
        objects_track: ["person", "car"],
        ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
        camera_fps: 15,
        detection_fps: 5,
      },
    ],
  };
}

describe("live-push-reducer (6-channel MQTT->WS)", () => {
  it("handles events upsert, chronological sort, sub_label AI badge, zones, and delete", () => {
    let state: LivePanelState = { ...createInitialLivePanelState(), config: makeConfig() };

    const res1 = reduceWsPushMessage(
      state,
      {
        channel: "events",
        type: "new",
        payload: {
          id: "ev-1",
          camera: "cam_front",
          label: "person",
          sub_label: "Alice",
          score: 0.91,
          top_score: 0.94,
          start_time: 1000,
          end_time: null,
          has_clip: true,
          has_snapshot: true,
          retain_indefinitely: false,
          zones: ["einfahrt"],
          description: null,
        },
      },
      10_000,
    );
    state = res1.state;
    expect(state.events).toHaveLength(1);
    expect(res1.highlightZones).toEqual({ camera: "cam_front", zones: ["einfahrt"] });
    expect(res1.invalidateTimelineSegments).toBe(true);
    expect(state.aiBadgesByCamera.cam_front?.[0]).toMatchObject({
      type: "face",
      label: "Alice",
      score: 0.94,
    });

    const res2 = reduceWsPushMessage(
      state,
      {
        channel: "events",
        type: "new",
        payload: {
          id: "ev-2",
          camera: "cam_carport",
          label: "car",
          sub_label: "K-AB 123",
          score: 0.88,
          top_score: 0.88,
          start_time: 2000,
          end_time: null,
          has_clip: true,
          has_snapshot: true,
          retain_indefinitely: false,
          zones: [],
          description: null,
        },
      },
      11_000,
    );
    state = res2.state;
    expect(state.events.map((e) => e.id)).toEqual(["ev-2", "ev-1"]);
    expect(state.aiBadgesByCamera.cam_carport?.[0]).toMatchObject({
      type: "lpr",
      label: "K-AB 123",
    });

    const resDel = reduceWsPushMessage(
      state,
      { channel: "events", type: "delete", payload: { id: "ev-1" } },
      12_000,
    );
    expect(resDel.state.events.map((e) => e.id)).toEqual(["ev-2"]);
    expect(resDel.invalidateTimelineSegments).toBe(true);
  });

  it("handles reviews upsert and delete", () => {
    let state: LivePanelState = { ...createInitialLivePanelState(), config: makeConfig() };
    state = reduceWsPushMessage(state, {
      channel: "reviews",
      type: "new",
      payload: {
        id: "rev-1",
        camera: "cam_front",
        severity: "alert",
        start_time: 1500,
        end_time: null,
        has_been_reviewed: false,
        objects: ["person"],
        zones: ["einfahrt"],
        summary: null,
      },
    }).state;
    expect(state.reviews).toHaveLength(1);
    expect(state.reviews[0].has_been_reviewed).toBe(false);

    state = reduceWsPushMessage(state, {
      channel: "reviews",
      type: "delete",
      payload: { id: "rev-1" },
    }).state;
    expect(state.reviews).toHaveLength(0);
  });

  it("handles tracked_objects, patches matching event, caps badges, and prunes TTL", () => {
    let state: LivePanelState = { ...createInitialLivePanelState(), config: makeConfig() };
    state = reduceWsPushMessage(
      state,
      {
        channel: "events",
        type: "new",
        payload: {
          id: "ev-10",
          camera: "cam_front",
          label: "person",
          sub_label: null,
          score: 0.8,
          top_score: 0.85,
          start_time: 1000,
          end_time: null,
          has_clip: true,
          has_snapshot: true,
          retain_indefinitely: false,
          zones: [],
          description: null,
        },
      },
      1000,
    ).state;

    state = reduceWsPushMessage(
      state,
      {
        channel: "tracked_objects",
        payload: {
          id: "ev-10",
          camera: "cam_front",
          type: "face",
          name: "Anna",
          score: 0.93,
        },
      },
      2000,
    ).state;
    expect(state.events[0].sub_label).toBe("Anna");
    expect(state.aiBadgesByCamera.cam_front?.[0].label).toBe("Anna");

    state = reduceWsPushMessage(
      state,
      {
        channel: "tracked_objects",
        payload: {
          id: "ev-10",
          camera: "cam_front",
          type: "description",
          text: "Person an der Haustür",
        },
      },
      3000,
    ).state;
    expect(state.events[0].description).toBe("Person an der Haustür");

    for (let i = 0; i < 6; i++) {
      state = reduceWsPushMessage(
        state,
        {
          channel: "tracked_objects",
          payload: {
            id: `obj-${i}`,
            camera: "cam_carport",
            type: "lpr",
            text: `K-XX ${i}`,
          },
        },
        4000 + i,
      ).state;
    }
    expect(state.aiBadgesByCamera.cam_carport?.length).toBe(MAX_AI_BADGES_PER_CAMERA);

    const pruned = pruneExpiredAiBadges(
      state.aiBadgesByCamera,
      2000 + AI_BADGE_TTL_MS + 1,
    );
    expect(pruned.cam_front).toBeUndefined();
  });

  it("handles stats FPS sync, camera_state (motion, active_count, birdseye), and availability resync", () => {
    let state: LivePanelState = { ...createInitialLivePanelState(), config: makeConfig() };

    const statsRes = reduceWsPushMessage(state, {
      channel: "stats",
      payload: {
        service_uptime: 120,
        version: "0.14.0",
        detectors: {},
        storage: {},
        cameras: {
          cam_front: { camera_fps: 0, detection_fps: 0 },
        },
      },
    });
    state = statsRes.state;
    expect(statsRes.statsUpdatedCameras).toEqual(["cam_front"]);
    expect(state.config?.cameras[0].camera_fps).toBe(0);

    state = reduceWsPushMessage(state, {
      channel: "camera_state",
      payload: { camera: "cam_front", feature: "motion_active", value: true },
    }).state;
    expect(state.liveCameraStatus.cam_front.motionActive).toBe(true);

    state = reduceWsPushMessage(state, {
      channel: "camera_state",
      payload: {
        camera: "cam_front",
        feature: "active_count",
        object_label: "person",
        count: 2,
      },
    }).state;
    expect(state.liveCameraStatus.cam_front.activeObjects.person).toBe(2);

    state = reduceWsPushMessage(state, {
      channel: "camera_state",
      payload: { camera: "*", feature: "birdseye_mode", value: "MOTION" },
    }).state;
    expect(state.config?.birdseye?.mode).toBe("motion");

    // Fail-closed on unknown camera
    const beforeUnknown = state;
    state = reduceWsPushMessage(state, {
      channel: "camera_state",
      payload: { camera: "UNKNOWN_CAM", feature: "motion_active", value: true },
    }).state;
    expect(state.liveCameraStatus.UNKNOWN_CAM).toBeUndefined();
    expect(state).toBe(beforeUnknown);

    // Availability offline -> online triggers soft resync
    const offRes = reduceWsPushMessage(state, {
      channel: "availability",
      payload: { online: false },
    });
    expect(offRes.state.frigateOnline).toBe(false);
    expect(offRes.triggerSoftResync).toBe(false);

    const onRes = reduceWsPushMessage(offRes.state, {
      channel: "availability",
      payload: { online: true },
    });
    expect(onRes.state.frigateOnline).toBe(true);
    expect(onRes.triggerSoftResync).toBe(true);
  });
});
