"""Constants for the Frigate Station integration."""

from __future__ import annotations

import re
from typing import Any, Final

DOMAIN: Final = "frigate_station"

DEFAULT_BASE_URL: Final = "http://frigate.local:5000"
CONF_BASE_URL: Final = "base_url"
CONF_MQTT_PREFIX: Final = "mqtt_topic_prefix"
CONF_OPERATION_MODE: Final = "operation_mode"
CONF_VERIFY_SSL: Final = "verify_ssl"
CONF_TOKEN: Final = "token"  # noqa: S105
CONF_MEDIA_TOKEN_TTL: Final = "media_token_ttl_seconds"  # noqa: S105
CONF_MIN_FREE_DISK_PERCENT: Final = "min_free_disk_percent"
CONF_EXPORT_RETENTION_DAYS: Final = "export_retention_days"
CONF_AUTO_CLEANUP_EXPORTS: Final = "auto_cleanup_exports"

MODE_UI_BRIDGE: Final = "ui_bridge"
MODE_FULL: Final = "full"
OPERATION_MODES: Final = (MODE_UI_BRIDGE, MODE_FULL)

DEFAULT_MQTT_PREFIX: Final = "frigate"
DEFAULT_OPERATION_MODE: Final = MODE_UI_BRIDGE


def normalize_operation_mode(value: Any) -> str:
    """Normalize operation mode fail-closed to 'ui_bridge' unless explicitly 'full'."""
    if isinstance(value, str) and value.strip().lower() == MODE_FULL:
        return MODE_FULL
    return DEFAULT_OPERATION_MODE
DEFAULT_VERIFY_SSL: Final = True
DEFAULT_MEDIA_TOKEN_TTL: Final = 180
MAX_MEDIA_TOKEN_TTL: Final = 300
DEFAULT_MIN_FREE_DISK_PERCENT: Final = 5.0
MIN_FREE_DISK_PERCENT_MIN: Final = 1.0
MIN_FREE_DISK_PERCENT_MAX: Final = 50.0
DEFAULT_EXPORT_RETENTION_DAYS: Final = 30
DEFAULT_AUTO_CLEANUP_EXPORTS: Final = False
MIN_EXPORT_RETENTION_DAYS: Final = 1
MAX_EXPORT_RETENTION_DAYS: Final = 365
DEFAULT_TIMEOUT_SECONDS: Final = 10
MAX_EXPORT_DURATION_SECONDS: Final = 3600
EXPORT_CLEANUP_INTERVAL_SECONDS: Final = 3600
AUDIO_EVENT_LABELS: Final = frozenset({"bark", "speech", "yell", "fire_alarm"})

COORDINATOR_UPDATE_INTERVAL_SECONDS: Final = 30

STORAGE_KEY_SIGNING: Final = f"{DOMAIN}.signing"
STORAGE_VERSION: Final = 1

SAFE_ID_RE: Final = re.compile(r"^[A-Za-z0-9._-]{1,128}$")
SAFE_PTZ_PRESET_RE: Final = re.compile(r"^[A-Za-z0-9 ._:-]{1,128}$")
GO2RTC_STREAMS_CACHE_TTL_SECONDS: Final = 15.0

EVENT_MEDIA_TYPES: Final = frozenset({"thumbnail.webp", "snapshot.jpg", "clip.mp4"})

FRONTEND_URL_BASE: Final = "/frigate_station_static"
PANEL_URL_PATH: Final = "frigate-station"
PANEL_TITLE: Final = "Frigate Station"
PANEL_ICON: Final = "mdi:cctv"
PANEL_WEBCOMPONENT: Final = "frigate-station-panel"

PTZ_ACTIONS: Final = frozenset({"move", "stop", "zoom", "preset"})
PTZ_DIRECTIONS: Final = frozenset({"up", "down", "left", "right", "in", "out"})
MAX_RECORDING_WINDOW_SECONDS: Final = 7 * 86400

ALLOWED_UPSTREAM_PREFIXES: Final = ("/api/", "/vod/", "/exports/", "/live/")

STREAM_CHUNK_SIZE: Final = 65536  # 64 KiB
MAX_PLAYLIST_BYTES: Final = 2 * 1024 * 1024  # 2 MiB
MAX_SDP_BYTES: Final = 65536  # 64 KiB
MAX_WS_MESSAGE_BYTES: Final = 4 * 1024 * 1024  # 4 MiB

STREAM_SOCK_CONNECT_TIMEOUT: Final = 10.0
STREAM_SOCK_READ_TIMEOUT: Final = 30.0
WS_HEARTBEAT_SECONDS: Final = 25.0
EXPORT_CACHE_TTL_SECONDS: Final = 15.0
MAX_VOD_WINDOW_SECONDS: Final = MAX_RECORDING_WINDOW_SECONDS  # 7 * 86400
CLOCK_SKEW_LEEWAY_SECONDS: Final = 5

SAFE_EXPORT_FILENAME_RE: Final = re.compile(r"^[A-Za-z0-9._-]{1,255}\.mp4$")
SAFE_VOD_PLAYLIST_RE: Final = re.compile(r"^(?:master|index(?:-[a-z0-9]+)*)\.m3u8$")
SAFE_VOD_SEGMENT_RE: Final = re.compile(
    r"^(?:init(?:-[a-z0-9]+)*\.mp4|seg-\d+(?:-[a-z0-9]+)*\.(?:m4s|ts))$"
)
# Strict single-range only (prevents multipart-range amplification DoS)
SAFE_RANGE_HEADER_RE: Final = re.compile(r"^bytes=(?:\d+-\d*|\d*-\d+)$")

ALLOWED_UPSTREAM_RESPONSE_HEADERS: Final = frozenset(
    {
        "Content-Type",
        "Content-Length",
        "Content-Range",
        "Accept-Ranges",
        "ETag",
        "Last-Modified",
    }
)

# MQTT event pipeline & WebSocket subscription limits
SAFE_MQTT_PREFIX_RE: Final = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
MAX_MQTT_PAYLOAD_BYTES: Final = 524_288  # 512 KiB
MAX_WS_SUBSCRIPTIONS_PER_USER: Final = 10
MAX_WS_SUBSCRIPTIONS_GLOBAL: Final = 100
MQTT_EVENT_UPDATE_COALESCE_SECONDS: Final = 0.25
MQTT_AUDIO_THROTTLE_SECONDS: Final = 1.0

MQTT_SUBSCRIPTION_CHANNELS: Final = frozenset(
    {"events", "reviews", "tracked_objects", "stats", "camera_state", "availability"}
)
ALLOWED_CAMERA_STATE_FEATURES: Final = frozenset(
    {
        "enabled",
        "detect",
        "recordings",
        "snapshots",
        "motion",
        "audio",
        "review_alerts",
        "review_detections",
        "improve_contrast",
        "ptz_autotracker",
        "birdseye",
        "birdseye_mode",
        "motion_threshold",
        "motion_contour_area",
    }
)
CAMERA_TOGGLE_FEATURE_MAP: Final[dict[str, str]] = {
    "detect": "detect",
    "record": "recordings",
    "recordings": "recordings",
    "snapshots": "snapshots",
    "audio": "audio",
    "alerts": "review_alerts",
    "review_alerts": "review_alerts",
    "detections": "review_detections",
    "review_detections": "review_detections",
    "motion": "motion",
    "improve_contrast": "improve_contrast",
    "ptz_autotracker": "ptz_autotracker",
    "enabled": "enabled",
    "birdseye": "birdseye",
}
NUMERIC_CAMERA_FEATURES: Final[dict[str, tuple[int, int]]] = {
    "motion_threshold": (1, 255),
    "motion_contour_area": (1, 1000),
}
BIRDSEYE_MODES: Final = frozenset({"CONTINUOUS", "MOTION", "OBJECTS"})
MAX_SEARCH_QUERY_LENGTH: Final = 512
MAX_EXPORT_NAME_LENGTH: Final = 256
MAX_EXPORTS_DELETE_BATCH: Final = 50

FULL_PLATFORMS: Final[tuple[str, ...]] = (
    "camera",
    "binary_sensor",
    "sensor",
    "switch",
    "number",
    "select",
    "image",
    "button",
    "update",
)

SAFE_SEMVER_TAG_RE: Final = re.compile(
    r"^[0-9]+\.[0-9]+\.[0-9]+(?:-[A-Za-z0-9._-]+)?$"
)
RELEASE_URL_BASE: Final = "https://github.com/blakeblackshear/frigate/releases/tag/v"

SERVICE_EXPORT_CLIP: Final = "export_clip"
SERVICE_PTZ_MOVE: Final = "ptz_move"
SERVICE_PTZ_PRESET: Final = "ptz_preset"
SERVICE_MARK_REVIEWED: Final = "mark_reviewed"
SERVICE_CLEANUP_OLD_EXPORTS: Final = "cleanup_old_exports"
ALL_SERVICES: Final[tuple[str, ...]] = (
    SERVICE_EXPORT_CLIP,
    SERVICE_PTZ_MOVE,
    SERVICE_PTZ_PRESET,
    SERVICE_MARK_REVIEWED,
    SERVICE_CLEANUP_OLD_EXPORTS,
)

MAX_PTZ_DURATION_SECONDS: Final = 10.0
DEFAULT_PTZ_SPEED: Final = 0.5
MIN_PTZ_SPEED: Final = 0.1
MAX_PTZ_SPEED: Final = 1.0
DEFAULT_EXPORT_LOOKBACK_SECONDS: Final = 60
MAX_EXPORT_LOOKBACK_SECONDS: Final = MAX_EXPORT_DURATION_SECONDS
MAX_REVIEW_BULK_IDS: Final = 200

PTZ_SERVICE_DIRECTION_TO_MQTT: Final[dict[str, str]] = {
    "up": "MOVE_UP",
    "down": "MOVE_DOWN",
    "left": "MOVE_LEFT",
    "right": "MOVE_RIGHT",
    "zoom_in": "ZOOM_IN",
    "zoom_out": "ZOOM_OUT",
    "stop": "STOP",
}

SIGNAL_FRIGATE_EVENT: Final = f"{DOMAIN}_mqtt_event"
SIGNAL_FRIGATE_REVIEW: Final = f"{DOMAIN}_mqtt_review"
SIGNAL_FRIGATE_TRACKED_OBJECT: Final = f"{DOMAIN}_mqtt_tracked_object"
SIGNAL_FRIGATE_STATS: Final = f"{DOMAIN}_mqtt_stats"
SIGNAL_FRIGATE_CAMERA_STATE: Final = f"{DOMAIN}_mqtt_camera_state"
SIGNAL_FRIGATE_AVAILABILITY: Final = f"{DOMAIN}_mqtt_availability"
SIGNAL_FRIGATE_ENTITY_UPDATE: Final = f"{DOMAIN}_entity_update"
