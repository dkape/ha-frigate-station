import type {
  AiBadge,
  AiBadgeType,
  CameraLiveUiState,
  CameraMetadata,
  CameraToggleFeature,
  FrigateConfigResponse,
  FrigateEvent,
  FrigateReview,
  FrigateStats,
  WsPushMessage,
} from "../types.js";

export const AI_BADGE_TTL_MS = 45_000;
export const MAX_AI_BADGES_PER_CAMERA = 4;
export const MAX_EVENTS_BUFFER = 100;
export const MAX_REVIEWS_BUFFER = 100;

export interface LivePanelState {
  config: FrigateConfigResponse | null;
  events: FrigateEvent[];
  reviews: FrigateReview[];
  stats: FrigateStats | null;
  liveCameraStatus: Record<string, CameraLiveUiState>;
  aiBadgesByCamera: Record<string, AiBadge[]>;
  frigateOnline: boolean;
}

export interface ReducePushResult {
  state: LivePanelState;
  highlightZones?: { camera: string; zones: string[] };
  invalidateTimelineSegments?: boolean;
  triggerSoftResync?: boolean;
  statsUpdatedCameras?: string[];
}

export function createInitialLivePanelState(): LivePanelState {
  return {
    config: null,
    events: [],
    reviews: [],
    stats: null,
    liveCameraStatus: {},
    aiBadgesByCamera: {},
    frigateOnline: true,
  };
}

export function mapMqttCameraStateFeature(
  feature: string,
): CameraToggleFeature | null {
  switch (feature) {
    case "detect":
      return "detect";
    case "recordings":
    case "record":
      return "record";
    case "snapshots":
      return "snapshots";
    case "audio":
      return "audio";
    case "review_alerts":
    case "alerts":
      return "alerts";
    default:
      return null;
  }
}

export function applyCameraFeatureToggle(
  cam: CameraMetadata,
  feature: CameraToggleFeature,
  enabled: boolean,
): CameraMetadata {
  switch (feature) {
    case "detect":
      return { ...cam, detect_enabled: enabled };
    case "record":
      return { ...cam, record_enabled: enabled };
    case "snapshots":
      return { ...cam, snapshots_enabled: enabled };
    case "audio":
      return { ...cam, audio_enabled: enabled };
    case "alerts":
      return { ...cam, review_alerts_enabled: enabled };
  }
}

function isKnownCamera(
  config: FrigateConfigResponse | null,
  camera: string,
): boolean {
  if (!config) return true;
  return config.cameras.some((c) => c.name === camera);
}

function inferSubLabelBadgeType(
  label: unknown,
): Extract<AiBadgeType, "face" | "lpr" | "classification"> {
  if (typeof label === "string") {
    const lower = label.toLowerCase();
    if (lower === "car" || lower === "license_plate" || lower === "vehicle") {
      return "lpr";
    }
    if (lower === "person" || lower === "face") {
      return "face";
    }
  }
  return "classification";
}

function normalizeTrackedObjectType(
  rawType: unknown,
): Extract<AiBadgeType, "face" | "lpr" | "classification"> | "description" {
  if (typeof rawType !== "string") return "classification";
  const lower = rawType.toLowerCase();
  if (lower === "face") return "face";
  if (lower === "lpr" || lower === "license_plate") return "lpr";
  if (lower === "description") return "description";
  return "classification";
}

function upsertAiBadge(
  byCamera: Record<string, AiBadge[]>,
  camera: string,
  badge: Omit<AiBadge, "updatedAtMs" | "expiresAtMs">,
  nowMs: number,
): Record<string, AiBadge[]> {
  const existing = (byCamera[camera] ?? []).filter(
    (b) => b.expiresAtMs > nowMs && !(b.type === badge.type && b.label === badge.label),
  );
  const nextBadge: AiBadge = {
    ...badge,
    updatedAtMs: nowMs,
    expiresAtMs: nowMs + AI_BADGE_TTL_MS,
  };
  return {
    ...byCamera,
    [camera]: [nextBadge, ...existing].slice(0, MAX_AI_BADGES_PER_CAMERA),
  };
}

export function pruneExpiredAiBadges(
  byCamera: Record<string, AiBadge[]>,
  nowMs: number,
): Record<string, AiBadge[]> {
  let changed = false;
  const next: Record<string, AiBadge[]> = {};
  for (const [cam, badges] of Object.entries(byCamera)) {
    const active = badges.filter((b) => b.expiresAtMs > nowMs);
    if (active.length !== badges.length) {
      changed = true;
    }
    if (active.length > 0) {
      next[cam] = active;
    }
  }
  return changed ? next : byCamera;
}

function upsertEventSorted(
  events: FrigateEvent[],
  incoming: FrigateEvent,
): FrigateEvent[] {
  const merged = [incoming, ...events.filter((ev) => ev.id !== incoming.id)];
  merged.sort((a, b) => (b.start_time ?? 0) - (a.start_time ?? 0));
  return merged.slice(0, MAX_EVENTS_BUFFER);
}

function upsertReviewSorted(
  reviews: FrigateReview[],
  incoming: FrigateReview,
): FrigateReview[] {
  const merged = [incoming, ...reviews.filter((r) => r.id !== incoming.id)];
  merged.sort((a, b) => (b.start_time ?? 0) - (a.start_time ?? 0));
  return merged.slice(0, MAX_REVIEWS_BUFFER);
}

function getCameraLiveState(
  map: Record<string, CameraLiveUiState>,
  camera: string,
  nowMs: number,
): CameraLiveUiState {
  return (
    map[camera] ?? {
      motionActive: false,
      activeObjects: {},
      lastUpdatedMs: nowMs,
    }
  );
}

/**
 * Pure, side-effect-free reducer for all 6 WS push channels
 * (`events`, `reviews`, `tracked_objects`, `stats`, `camera_state`, `availability`).
 */
export function reduceWsPushMessage(
  state: LivePanelState,
  msg: WsPushMessage,
  nowMs = Date.now(),
): ReducePushResult {
  const payload = msg.payload ?? {};
  const msgType = (msg.type ?? msg.event_type ?? "").toLowerCase();

  if (msg.channel === "events") {
    const id = typeof payload.id === "string" ? payload.id : null;
    if (msgType === "delete" && id) {
      return {
        state: {
          ...state,
          events: state.events.filter((ev) => ev.id !== id),
        },
        invalidateTimelineSegments: true,
      };
    }

    const camera = typeof payload.camera === "string" ? payload.camera : null;
    if (!camera || !id || !isKnownCamera(state.config, camera)) {
      return { state };
    }

    const incoming = payload as unknown as FrigateEvent;
    const zones = Array.isArray(payload.zones)
      ? payload.zones.filter((z): z is string => typeof z === "string")
      : [];

    let nextBadges = state.aiBadgesByCamera;
    if (typeof payload.sub_label === "string" && payload.sub_label.trim().length > 0) {
      const subLabel = payload.sub_label.trim();
      const score =
        typeof payload.top_score === "number"
          ? payload.top_score
          : typeof payload.score === "number"
            ? payload.score
            : undefined;
      nextBadges = upsertAiBadge(
        nextBadges,
        camera,
        {
          id: `${id}:sub_label`,
          type: inferSubLabelBadgeType(payload.label),
          label: subLabel,
          score,
        },
        nowMs,
      );
    }

    return {
      state: {
        ...state,
        events: upsertEventSorted(state.events, incoming),
        aiBadgesByCamera: nextBadges,
      },
      highlightZones: zones.length > 0 ? { camera, zones } : undefined,
      invalidateTimelineSegments: true,
    };
  }

  if (msg.channel === "reviews") {
    const id = typeof payload.id === "string" ? payload.id : null;
    if (msgType === "delete" && id) {
      return {
        state: {
          ...state,
          reviews: state.reviews.filter((r) => r.id !== id),
        },
      };
    }
    const camera = typeof payload.camera === "string" ? payload.camera : null;
    if (!id || !camera || !isKnownCamera(state.config, camera)) {
      return { state };
    }
    const incoming = payload as unknown as FrigateReview;
    return {
      state: {
        ...state,
        reviews: upsertReviewSorted(state.reviews, incoming),
      },
    };
  }

  if (msg.channel === "tracked_objects") {
    const camera = typeof payload.camera === "string" ? payload.camera : null;
    if (!camera || !isKnownCamera(state.config, camera)) {
      return { state };
    }
    const id = typeof payload.id === "string" ? payload.id : `tracked-${nowMs}`;
    const objType = normalizeTrackedObjectType(payload.type);
    const rawName = typeof payload.name === "string" ? payload.name.trim() : "";
    const rawText = typeof payload.text === "string" ? payload.text.trim() : "";
    const displayLabel = rawName || rawText;
    const score = typeof payload.score === "number" ? payload.score : undefined;

    let nextBadges = state.aiBadgesByCamera;
    if (objType !== "description" && displayLabel.length > 0) {
      nextBadges = upsertAiBadge(
        nextBadges,
        camera,
        {
          id,
          type: objType,
          label: displayLabel,
          score,
        },
        nowMs,
      );
    }

    let nextEvents = state.events;
    if (typeof payload.id === "string") {
      const idx = state.events.findIndex((ev) => ev.id === payload.id);
      if (idx !== -1) {
        const current = state.events[idx];
        const patched: FrigateEvent =
          objType === "description" && rawText
            ? { ...current, description: rawText }
            : displayLabel
              ? { ...current, sub_label: displayLabel }
              : current;
        if (patched !== current) {
          nextEvents = [...state.events];
          nextEvents[idx] = patched;
        }
      }
    }

    return {
      state: {
        ...state,
        events: nextEvents,
        aiBadgesByCamera: nextBadges,
      },
    };
  }

  if (msg.channel === "stats") {
    const nextStats = payload as unknown as FrigateStats;
    const camStats =
      payload.cameras && typeof payload.cameras === "object"
        ? (payload.cameras as Record<string, Record<string, unknown>>)
        : null;

    let nextConfig = state.config;
    const updatedCameras: string[] = [];

    if (state.config && camStats) {
      const nextCameras = state.config.cameras.map((cam) => {
        const entry = camStats[cam.name];
        if (!entry || typeof entry !== "object") return cam;
        const camFps =
          typeof entry.camera_fps === "number" ? entry.camera_fps : cam.camera_fps;
        const detFps =
          typeof entry.detection_fps === "number"
            ? entry.detection_fps
            : cam.detection_fps;
        if (camFps !== cam.camera_fps || detFps !== cam.detection_fps) {
          updatedCameras.push(cam.name);
          return { ...cam, camera_fps: camFps, detection_fps: detFps };
        }
        return cam;
      });
      if (updatedCameras.length > 0) {
        nextConfig = { ...state.config, cameras: nextCameras };
      }
    }

    return {
      state: {
        ...state,
        stats: nextStats,
        config: nextConfig,
      },
      statsUpdatedCameras: updatedCameras.length > 0 ? updatedCameras : undefined,
    };
  }

  if (msg.channel === "camera_state") {
    const camera = typeof payload.camera === "string" ? payload.camera : null;
    const rawFeature = typeof payload.feature === "string" ? payload.feature : null;
    const val = payload.value;
    if (!camera || !rawFeature) {
      return { state };
    }

    if (camera === "*") {
      if (!state.config?.birdseye) return { state };
      if (rawFeature === "birdseye" && typeof val === "boolean") {
        return {
          state: {
            ...state,
            config: {
              ...state.config,
              birdseye: { ...state.config.birdseye, enabled: val },
            },
          },
        };
      }
      if (rawFeature === "birdseye_mode" && typeof val === "string") {
        return {
          state: {
            ...state,
            config: {
              ...state.config,
              birdseye: { ...state.config.birdseye, mode: val.toLowerCase() },
            },
          },
        };
      }
      return { state };
    }

    if (!isKnownCamera(state.config, camera)) {
      return { state };
    }

    if (rawFeature === "motion_active" && typeof val === "boolean") {
      const prev = getCameraLiveState(state.liveCameraStatus, camera, nowMs);
      return {
        state: {
          ...state,
          liveCameraStatus: {
            ...state.liveCameraStatus,
            [camera]: { ...prev, motionActive: val, lastUpdatedMs: nowMs },
          },
        },
      };
    }

    if (rawFeature === "active_count") {
      const objLabel =
        typeof payload.object_label === "string" && payload.object_label
          ? payload.object_label
          : "object";
      const count =
        typeof payload.count === "number"
          ? Math.max(0, Math.floor(payload.count))
          : typeof val === "number"
            ? Math.max(0, Math.floor(val))
            : 0;
      const prev = getCameraLiveState(state.liveCameraStatus, camera, nowMs);
      const nextActive = { ...prev.activeObjects };
      if (count > 0) {
        nextActive[objLabel] = count;
      } else {
        delete nextActive[objLabel];
      }
      return {
        state: {
          ...state,
          liveCameraStatus: {
            ...state.liveCameraStatus,
            [camera]: { ...prev, activeObjects: nextActive, lastUpdatedMs: nowMs },
          },
        },
      };
    }

    if (
      (rawFeature === "audio_dBFS" || rawFeature === "audio_rms") &&
      typeof val === "number"
    ) {
      const prev = getCameraLiveState(state.liveCameraStatus, camera, nowMs);
      return {
        state: {
          ...state,
          liveCameraStatus: {
            ...state.liveCameraStatus,
            [camera]: { ...prev, audioDbfs: val, lastUpdatedMs: nowMs },
          },
        },
      };
    }

    if (typeof val === "boolean" && state.config) {
      const mapped = mapMqttCameraStateFeature(rawFeature);
      let updated = false;
      const nextCameras = state.config.cameras.map((cam) => {
        if (cam.name !== camera) return cam;
        if (mapped) {
          updated = true;
          return applyCameraFeatureToggle(cam, mapped, val);
        }
        if (rawFeature === "enabled") {
          updated = true;
          return { ...cam, enabled: val };
        }
        if (rawFeature === "motion") {
          updated = true;
          return { ...cam, motion_enabled: val };
        }
        if (rawFeature === "review_detections") {
          updated = true;
          return { ...cam, review_detections_enabled: val };
        }
        return cam;
      });
      if (updated) {
        return {
          state: {
            ...state,
            config: { ...state.config, cameras: nextCameras },
          },
        };
      }
    }

    return { state };
  }

  if (msg.channel === "availability") {
    const hasOnline = typeof payload.online === "boolean";
    const hasStatus = typeof payload.status === "string";
    if (!hasOnline && !hasStatus) {
      return { state };
    }
    const online = hasOnline
      ? (payload.online as boolean)
      : payload.status === "online";
    const wasOffline = !state.frigateOnline;
    return {
      state: {
        ...state,
        frigateOnline: online,
      },
      triggerSoftResync: wasOffline && online,
    };
  }

  return { state };
}
