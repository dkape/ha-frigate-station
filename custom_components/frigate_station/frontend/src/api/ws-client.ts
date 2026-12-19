import type {
  BirdseyeMode,
  BirdseyeStatusResponse,
  CameraToggleFeature,
  CameraToggleResponse,
  ExportCreateParams,
  ExportCreateResponse,
  FrigateConfigResponse,
  FrigateEvent,
  FrigateExport,
  FrigateReview,
  FrigateStats,
  HomeAssistant,
  PtzAction,
  PtzDirection,
  PtzInfoResponse,
  RecordingSegment,
  RecordingSegmentsResult,
  SemanticSearchParams,
  SemanticSearchResponse,
  StreamUrlsResponse,
  VodUrlResponse,
  WebRtcOfferResponse,
  WsPushMessage,
} from "../types.js";

const SAFE_MEDIA_PREFIX = "/api/frigate_station/";

/**
 * Validate that a media URL points exclusively to our authenticated HA proxy
 * without path traversal, control characters, or protocol-relative redirects.
 */
export function isSafeMediaUrl(url: string | null | undefined): string | null {
  if (typeof url !== "string" || url.length === 0) {
    return null;
  }
  const trimmed = url.trim();
  if (!trimmed.startsWith(SAFE_MEDIA_PREFIX)) {
    return null;
  }
  if (trimmed.startsWith("//") || trimmed.includes("..") || /[\s\0\r\n]/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Convert a validated relative HA proxy path into a same-origin WebSocket URL.
 * Derives ws/wss dynamically from window.location.protocol without literal scheme prefixes.
 */
export function isSafeWsProxyUrl(path: string | null | undefined): string | null {
  const safePath = isSafeMediaUrl(path);
  if (!safePath) {
    return null;
  }
  if (typeof window === "undefined" || !window.location?.host) {
    return null;
  }
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}${safePath}`;
}

/**
 * Extract the HMAC token expiration timestamp (in milliseconds) from a signed proxy URL.
 */
export function parseTokenExpiryMs(url: string | null | undefined): number | null {
  if (typeof url !== "string" || !url.includes("?")) {
    return null;
  }
  const queryIdx = url.indexOf("?");
  const params = new URLSearchParams(url.slice(queryIdx + 1));
  const rawExp = params.get("exp");
  if (!rawExp) {
    return null;
  }
  const parsed = Number(rawExp);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }
  return parsed * 1000;
}

export interface EventsListParams {
  cameras?: string[];
  labels?: string[];
  zones?: string[];
  sub_labels?: string[];
  has_clip?: boolean;
  has_snapshot?: boolean;
  after?: number;
  before?: number;
  limit?: number;
}

export interface ReviewsListParams {
  cameras?: string[];
  severity?: "alert" | "detection";
  reviewed?: boolean;
  after?: number;
  before?: number;
  limit?: number;
}

export interface PtzCommandParams {
  camera: string;
  action: PtzAction;
  direction?: PtzDirection;
  speed?: number;
  preset?: string;
}

/** Typed wrapper over Home Assistant WebSocket commands for frigate_station. */
export class FrigateStationClient {
  private readonly hass: HomeAssistant;

  constructor(hass: HomeAssistant) {
    this.hass = hass;
  }

  async getConfig(entryId?: string): Promise<FrigateConfigResponse> {
    const payload: Record<string, unknown> = { type: "frigate_station/config/get" };
    if (entryId) {
      payload.entry_id = entryId;
    }
    return this.hass.callWS<FrigateConfigResponse>(payload);
  }

  async listEvents(params: EventsListParams = {}): Promise<FrigateEvent[]> {
    const payload: Record<string, unknown> = {
      type: "frigate_station/events/list",
      limit: params.limit ?? 50,
    };
    if (params.cameras?.length) payload.cameras = params.cameras;
    if (params.labels?.length) payload.labels = params.labels;
    if (params.zones?.length) payload.zones = params.zones;
    if (params.sub_labels?.length) payload.sub_labels = params.sub_labels;
    if (params.has_clip !== undefined) payload.has_clip = params.has_clip;
    if (params.has_snapshot !== undefined) payload.has_snapshot = params.has_snapshot;
    if (params.after !== undefined) payload.after = params.after;
    if (params.before !== undefined) payload.before = params.before;

    const res = await this.hass.callWS<{ events: FrigateEvent[] }>(payload);
    return Array.isArray(res?.events) ? res.events : [];
  }

  async setEventRetain(
    eventId: string,
    retain: boolean,
  ): Promise<{ event_id: string; retain: boolean }> {
    return this.hass.callWS({
      type: "frigate_station/events/retain",
      event_id: eventId,
      retain,
    });
  }

  async deleteEvent(eventId: string): Promise<{ event_id: string; deleted: boolean }> {
    return this.hass.callWS({
      type: "frigate_station/events/delete",
      event_id: eventId,
    });
  }

  async listReviews(params: ReviewsListParams = {}): Promise<FrigateReview[]> {
    const payload: Record<string, unknown> = {
      type: "frigate_station/reviews/list",
      limit: params.limit ?? 50,
    };
    if (params.cameras?.length) payload.cameras = params.cameras;
    if (params.severity) payload.severity = params.severity;
    if (params.reviewed !== undefined) payload.reviewed = params.reviewed;
    if (params.after !== undefined) payload.after = params.after;
    if (params.before !== undefined) payload.before = params.before;

    const res = await this.hass.callWS<{ reviews: FrigateReview[] }>(payload);
    return Array.isArray(res?.reviews) ? res.reviews : [];
  }

  async markReviewed(
    reviewIds: string[],
    reviewed = true,
  ): Promise<{ updated: number }> {
    if (reviewIds.length === 0) {
      return { updated: 0 };
    }
    return this.hass.callWS({
      type: "frigate_station/reviews/mark_reviewed",
      review_ids: reviewIds,
      reviewed,
    });
  }

  async getRecordingSegments(
    camera: string,
    after: number,
    before: number,
  ): Promise<RecordingSegment[]> {
    const res = await this.getRecordingSegmentsWithVod(camera, after, before);
    return res.segments;
  }

  async getRecordingSegmentsWithVod(
    camera: string,
    after: number,
    before: number,
  ): Promise<RecordingSegmentsResult> {
    const res = await this.hass.callWS<RecordingSegmentsResult>({
      type: "frigate_station/recordings/segments",
      camera,
      after,
      before,
    });
    return {
      camera: res?.camera ?? camera,
      segments: Array.isArray(res?.segments) ? res.segments : [],
      vod_url: res?.vod_url ?? null,
    };
  }

  async getBirdseye(): Promise<BirdseyeStatusResponse> {
    return this.hass.callWS<BirdseyeStatusResponse>({
      type: "frigate_station/birdseye",
      action: "get",
    });
  }

  async setBirdseyeMode(
    mode: BirdseyeMode,
  ): Promise<{ action: string; mode: string; ok: boolean }> {
    return this.hass.callWS<{ action: string; mode: string; ok: boolean }>({
      type: "frigate_station/birdseye",
      action: "set_mode",
      mode,
    });
  }

  async toggleBirdseye(
    enabled: boolean,
  ): Promise<{ action: string; enabled: boolean; ok: boolean }> {
    return this.hass.callWS<{ action: string; enabled: boolean; ok: boolean }>({
      type: "frigate_station/birdseye",
      action: "toggle",
      enabled,
    });
  }

  async sendPtzCommand(
    params: PtzCommandParams,
  ): Promise<{ camera: string; action: string; ok: boolean }> {
    const payload: Record<string, unknown> = {
      type: "frigate_station/ptz/command",
      camera: params.camera,
      action: params.action,
    };
    if (params.direction) payload.direction = params.direction;
    if (params.speed !== undefined) payload.speed = params.speed;
    if (params.preset) payload.preset = params.preset;
    return this.hass.callWS(payload);
  }

  async getSystemStats(): Promise<FrigateStats> {
    return this.hass.callWS<FrigateStats>({
      type: "frigate_station/system/stats",
    });
  }

  async getStreamUrls(stream: string, camera?: string): Promise<StreamUrlsResponse> {
    const payload: Record<string, unknown> = {
      type: "frigate_station/stream/urls",
      stream,
    };
    if (camera) {
      payload.camera = camera;
    }
    return this.hass.callWS<StreamUrlsResponse>(payload);
  }

  async sendWebRtcOffer(stream: string, sdp: string): Promise<WebRtcOfferResponse> {
    return this.hass.callWS<WebRtcOfferResponse>({
      type: "frigate_station/stream/webrtc_offer",
      stream,
      sdp,
    });
  }

  async getVodUrl(camera: string, start: number, end: number): Promise<VodUrlResponse> {
    return this.hass.callWS<VodUrlResponse>({
      type: "frigate_station/vod/url",
      camera,
      start: Math.floor(start),
      end: Math.floor(end),
    });
  }

  async getPtzInfo(camera: string): Promise<PtzInfoResponse> {
    return this.hass.callWS<PtzInfoResponse>({
      type: "frigate_station/ptz/info",
      camera,
    });
  }

  async toggleCameraFeature(
    camera: string,
    feature: CameraToggleFeature,
    enabled: boolean,
  ): Promise<CameraToggleResponse> {
    return this.hass.callWS<CameraToggleResponse>({
      type: "frigate_station/camera/toggle",
      camera,
      feature,
      enabled,
    });
  }

  async subscribeEvents(
    channels: string[],
    onMessage: (msg: WsPushMessage) => void,
    cameras?: string[],
  ): Promise<() => void> {
    if (!this.hass.connection?.subscribeMessage) {
      return () => undefined;
    }
    const payload: Record<string, unknown> = {
      type: "frigate_station/events/subscribe",
      channels,
    };
    if (cameras?.length) {
      payload.cameras = cameras;
    }
    return this.hass.connection.subscribeMessage<WsPushMessage>(onMessage, payload);
  }

  async searchSemantic(params: SemanticSearchParams): Promise<SemanticSearchResponse> {
    const payload: Record<string, unknown> = {
      type: "frigate_station/search/semantic",
      query: params.query,
      search_type: params.search_type ?? "thumbnail",
      limit: params.limit ?? 25,
      offset: params.offset ?? 0,
    };
    if (params.cameras?.length) payload.cameras = params.cameras;
    if (params.labels?.length) payload.labels = params.labels;
    if (params.zones?.length) payload.zones = params.zones;
    if (params.sub_labels?.length) payload.sub_labels = params.sub_labels;
    if (params.after !== undefined) payload.after = params.after;
    if (params.before !== undefined) payload.before = params.before;
    if (params.min_score !== undefined) payload.min_score = params.min_score;

    const res = await this.hass.callWS<SemanticSearchResponse>(payload);
    return {
      query: res?.query ?? params.query,
      search_type: res?.search_type ?? params.search_type ?? "thumbnail",
      results: Array.isArray(res?.results) ? res.results : [],
    };
  }

  async listExports(entryId?: string): Promise<FrigateExport[]> {
    const payload: Record<string, unknown> = {
      type: "frigate_station/exports/list",
    };
    if (entryId) payload.entry_id = entryId;
    const res = await this.hass.callWS<{ exports?: FrigateExport[] }>(payload);
    return Array.isArray(res?.exports) ? res.exports : [];
  }

  async createExport(params: ExportCreateParams): Promise<ExportCreateResponse> {
    const payload: Record<string, unknown> = {
      type: "frigate_station/exports/create",
      camera: params.camera,
      start_time: Math.floor(params.start_time),
      end_time: Math.floor(params.end_time),
    };
    if (params.source) payload.source = params.source;
    if (params.name) payload.name = params.name;
    if (params.export_case_id) payload.export_case_id = params.export_case_id;
    if (params.chapters) payload.chapters = params.chapters;
    return this.hass.callWS<ExportCreateResponse>(payload);
  }

  async deleteExports(
    exportIds: string[],
    entryId?: string,
  ): Promise<{ deleted_ids: string[]; count: number }> {
    if (exportIds.length === 0) {
      return { deleted_ids: [], count: 0 };
    }
    const payload: Record<string, unknown> = {
      type: "frigate_station/exports/delete",
      export_ids: exportIds,
    };
    if (entryId) payload.entry_id = entryId;
    return this.hass.callWS<{ deleted_ids: string[]; count: number }>(payload);
  }
}
