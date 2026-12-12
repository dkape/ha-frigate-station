/** Type definitions matching custom_components/frigate_station WS API contracts. */

export interface HomeAssistantUser {
  id: string;
  name?: string;
  is_admin?: boolean;
}

export interface HomeAssistantConnection {
  subscribeMessage?<T = unknown>(
    callback: (msg: T) => void,
    params: Record<string, unknown>,
  ): Promise<() => void>;
}

export interface HomeAssistant {
  user?: HomeAssistantUser;
  connection?: HomeAssistantConnection;
  callWS<T = unknown>(msg: Record<string, unknown>): Promise<T>;
}

export interface ZoneDefinition {
  name: string;
  points: Array<[number, number]>;
  color: [number, number, number];
  objects: string[];
}

export interface PtzCapabilities {
  pan_tilt: boolean;
  zoom: boolean;
  autotracking: boolean;
  presets: string[];
}

export interface CameraMetadata {
  name: string;
  enabled: boolean;
  detect_enabled: boolean;
  record_enabled: boolean;
  snapshots_enabled: boolean;
  audio_enabled: boolean;
  review_alerts_enabled?: boolean;
  review_detections_enabled?: boolean;
  motion_enabled?: boolean;
  zones: string[];
  zone_definitions?: ZoneDefinition[];
  objects_track: string[];
  ptz: PtzCapabilities;
  camera_fps: number;
  detection_fps: number;
  snapshot_url?: string;
}

export interface DiskPolicyConfig {
  min_free_disk_percent: number;
  export_retention_days: number;
}

export interface DiskPolicyStatus extends DiskPolicyConfig {
  min_free_percent_observed: number | null;
  critical_mount: string | null;
  exports_blocked: boolean;
}

export interface SemanticSearchConfig {
  enabled: boolean;
  reindex?: boolean;
  model_size?: string;
}

export type BirdseyeMode = "continuous" | "motion" | "objects";

export interface BirdseyeConfig {
  enabled: boolean;
  mode: BirdseyeMode | string;
  restream: boolean;
  width: number;
  height: number;
}

export interface BirdseyeStatusResponse {
  birdseye: Partial<BirdseyeConfig>;
  stream_available: boolean;
  webrtc_ws_url: string | null;
  mse_ws_url: string | null;
  webrtc_http_url: string | null;
  restream_hint: string | null;
}

export interface FrigateConfigResponse {
  version: string;
  operation_mode: string;
  cameras: CameraMetadata[];
  labels: string[];
  zones: string[];
  go2rtc_streams: string[];
  disk_policy?: DiskPolicyConfig;
  birdseye?: BirdseyeConfig;
  semantic_search?: SemanticSearchConfig;
  mqtt_connected?: boolean;
}

export interface FrigateEvent {
  id: string;
  camera: string;
  label: string;
  sub_label: string | null;
  score: number;
  top_score: number;
  start_time: number;
  end_time: number | null;
  has_clip: boolean;
  has_snapshot: boolean;
  retain_indefinitely: boolean;
  zones: string[];
  description: string | null;
  thumbnail_url?: string;
  snapshot_url?: string;
  clip_url?: string;
  event_type?: "object" | "audio" | string;
  audio_dbfs?: number | null;
  attributes?: string[];
  search_distance?: number | null;
  search_source?: string | null;
}

export type SemanticSearchType = "thumbnail" | "description";

export interface SemanticSearchParams {
  query: string;
  search_type?: SemanticSearchType;
  cameras?: string[];
  labels?: string[];
  zones?: string[];
  sub_labels?: string[];
  after?: number;
  before?: number;
  min_score?: number;
  limit?: number;
  offset?: number;
}

export interface SemanticSearchResponse {
  query: string;
  search_type: SemanticSearchType;
  results: FrigateEvent[];
}

export interface FrigateExport {
  id: string;
  camera: string;
  name: string;
  date: number;
  in_progress: boolean;
  export_case: string | null;
  download_url?: string;
}

export interface ExportCreateParams {
  camera: string;
  start_time: number;
  end_time: number;
  source?: "recordings" | "preview";
  name?: string;
  export_case_id?: string;
  chapters?: "none" | "recording_segments" | "review_items";
}

export interface ExportCreateResponse {
  success: boolean;
  export_id: string;
  message: string;
  disk_policy: DiskPolicyStatus;
}

export interface TimelineExportSelection {
  active: boolean;
  camera: string;
  startTs: number | null;
  endTs: number | null;
}

export interface FrigateReview {
  id: string;
  camera: string;
  severity: "alert" | "detection" | string;
  start_time: number;
  end_time: number | null;
  has_been_reviewed: boolean;
  objects: string[];
  zones: string[];
  summary: string | null;
}

export interface RecordingSegment {
  id: string;
  start_time: number;
  end_time: number;
  duration: number;
  motion: number;
  objects: number;
  events: number;
}

export interface RecordingSegmentsResult {
  camera: string;
  segments: RecordingSegment[];
  vod_url?: string | null;
}

export interface DetectorStats {
  inference_speed?: number;
  detection_start?: number;
  pid?: number;
}

export interface StorageMountStats {
  total?: number;
  used?: number;
  free?: number;
  mount_type?: string;
}

export interface FrigateStats {
  service_uptime: number;
  version: string;
  detectors: Record<string, DetectorStats>;
  storage: Record<string, StorageMountStats>;
  cameras: Record<string, Record<string, unknown>>;
  disk_policy?: DiskPolicyStatus;
}

export type LayoutMode = "1x1" | "2x2" | "1+3" | "birdseye";
export type ActiveTab = "monitor" | "events" | "system";
export type ZoomWindowMinutes = 15 | 60 | 360 | 1440;
export type PanelPlaybackMode = "live" | "vod" | "clip";
export type PlaybackRateOption = 0.5 | 1 | 2 | 4;

export interface VodSessionWindow {
  start: number;
  end: number;
}

export type VodPlaybackStatus =
  | "idle"
  | "loading"
  | "playing"
  | "paused"
  | "gap"
  | "error";
export type PtzAction = "move" | "stop" | "zoom" | "preset";
export type PtzDirection = "up" | "down" | "left" | "right" | "in" | "out";

export interface EventFilterState {
  tab: "alerts" | "detections" | "all" | "exports";
  camera: string;
  label: string;
  zone: string;
  subLabel: string;
  onlyUnreviewed: boolean;
  onlyWithClip: boolean;
  searchText: string;
  searchMode: "local" | "semantic";
  semanticSearchType: SemanticSearchType;
  audioLabels: string[];
  minAudioDbfs: number | null;
  classifications: string[];
  faces: string[];
  plates: string[];
}

export interface BaseLovelaceCardConfig {
  type?: string;
  title?: string;
}

export interface FrigateCameraCardConfig extends BaseLovelaceCardConfig {
  camera?: string;
  show_ptz?: boolean;
  show_zones?: boolean;
  show_quick_toggles?: boolean;
  limit?: number;
  compact_mobile?: boolean;
}

export interface FrigateEventsCardConfig extends BaseLovelaceCardConfig {
  camera?: string;
  limit?: number;
  label?: string;
  only_with_clip?: boolean;
}

export interface FrigateStatusCardConfig extends BaseLovelaceCardConfig {
  show_detectors?: boolean;
  show_offline_cameras?: boolean;
  show_camera_table?: boolean;
  refresh_interval?: number;
}

export type LovelaceCardConfig =
  | FrigateCameraCardConfig
  | FrigateEventsCardConfig
  | FrigateStatusCardConfig;

export type BottomSheetTab = "events" | "toggles" | "ptz";

export interface BottomSheetState {
  open: boolean;
  activeTab: BottomSheetTab;
}

export type CameraToggleFeature =
  | "detect"
  | "record"
  | "snapshots"
  | "audio"
  | "alerts";

export interface StreamCapabilities {
  video: boolean;
  audio: boolean;
  audio_codec: string | null;
  two_way_audio: boolean;
  mse_audio_supported: boolean;
}

export interface StreamUrlsResponse {
  stream: string;
  webrtc_http_url: string;
  webrtc_ws_url: string;
  mse_ws_url: string;
  snapshot_url?: string;
  expires_at?: number;
  capabilities?: StreamCapabilities;
}

export interface WebRtcOfferResponse {
  stream: string;
  sdp: string;
  type: "answer";
}

export interface VodUrlResponse {
  camera: string;
  start: number;
  end: number;
  master_url: string;
  index_url: string;
}

export interface PtzInfoResponse {
  camera: string;
  pan_tilt: boolean;
  zoom: boolean;
  autotracking: boolean;
  features: string[];
  presets: string[];
}

export interface CameraToggleResponse {
  camera: string;
  feature: CameraToggleFeature;
  upstream_feature: string;
  enabled: boolean;
  ok: boolean;
}

export interface WsPushMessage {
  channel: string;
  type?: string;
  event_type?: string;
  timestamp?: number;
  payload: Record<string, unknown>;
}

export type AiBadgeType = "face" | "lpr" | "classification" | "zone" | "motion" | "active";

export interface AiBadge {
  id: string;
  type: AiBadgeType;
  label: string;
  score?: number;
  updatedAtMs: number;
  expiresAtMs: number;
}

export interface CameraLiveUiState {
  motionActive: boolean;
  activeObjects: Record<string, number>;
  audioDbfs?: number;
  lastUpdatedMs: number;
}
