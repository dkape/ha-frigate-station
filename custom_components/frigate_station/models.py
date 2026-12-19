"""Typed data models and defensive parsers for Frigate 0.18 payloads."""

from __future__ import annotations

import math
import re
from dataclasses import dataclass, field, replace
from pathlib import PurePosixPath
from typing import Any

from .const import (
    AUDIO_EVENT_LABELS,
    DEFAULT_EXPORT_RETENTION_DAYS,
    DEFAULT_MIN_FREE_DISK_PERCENT,
    MAX_EXPORT_RETENTION_DAYS,
    MIN_EXPORT_RETENTION_DAYS,
    MIN_FREE_DISK_PERCENT_MAX,
    MIN_FREE_DISK_PERCENT_MIN,
)


@dataclass(frozen=True, slots=True)
class ZoneDefinition:
    """Normalized camera detection zone polygon from Frigate config."""

    name: str
    points: tuple[tuple[float, float], ...] = ()
    color: tuple[int, int, int] = (31, 119, 180)
    objects: tuple[str, ...] = ()

    def to_dict(self) -> dict[str, Any]:
        """Serialize zone definition for HA WebSocket responses."""
        return {
            "name": self.name,
            "points": [[x, y] for x, y in self.points],
            "color": list(self.color),
            "objects": list(self.objects),
        }


@dataclass(frozen=True, slots=True)
class PtzCapabilities:
    """ONVIF PTZ capabilities reported by Frigate for a camera."""

    pan_tilt: bool = False
    zoom: bool = False
    autotracking: bool = False
    presets: tuple[str, ...] = ()


@dataclass(frozen=True, slots=True)
class CameraMetadata:
    """Sanitized metadata for a single Frigate camera."""

    name: str
    enabled: bool = True
    detect_enabled: bool = True
    record_enabled: bool = False
    snapshots_enabled: bool = False
    audio_enabled: bool = False
    zones: tuple[str, ...] = ()
    objects_track: tuple[str, ...] = ()
    ptz: PtzCapabilities = field(default_factory=PtzCapabilities)
    camera_fps: float = 0.0
    detection_fps: float = 0.0
    review_alerts_enabled: bool = True
    review_detections_enabled: bool = True
    motion_enabled: bool = True
    zone_objects: dict[str, tuple[str, ...]] = field(default_factory=dict)
    zone_definitions: tuple[ZoneDefinition, ...] = ()
    detect_width: int = 0
    detect_height: int = 0
    detect_fps: int = 0
    audio_listen: tuple[str, ...] = ()
    motion_threshold: int = 25
    motion_contour_area: int = 10
    improve_contrast: bool = False
    ptz_autotracker_enabled: bool = False
    record_retain_mode: str | None = None
    record_retain_days: float | None = None

    def to_dict(self) -> dict[str, Any]:
        """Serialize camera metadata for HA WebSocket responses."""
        return {
            "name": self.name,
            "enabled": self.enabled,
            "detect_enabled": self.detect_enabled,
            "record_enabled": self.record_enabled,
            "snapshots_enabled": self.snapshots_enabled,
            "audio_enabled": self.audio_enabled,
            "zones": list(self.zones),
            "zone_objects": {k: list(v) for k, v in self.zone_objects.items()},
            "zone_definitions": [zd.to_dict() for zd in self.zone_definitions],
            "objects_track": list(self.objects_track),
            "ptz": {
                "pan_tilt": self.ptz.pan_tilt,
                "zoom": self.ptz.zoom,
                "autotracking": self.ptz.autotracking,
                "presets": list(self.ptz.presets),
            },
            "camera_fps": self.camera_fps,
            "detection_fps": self.detection_fps,
            "review_alerts_enabled": self.review_alerts_enabled,
            "review_detections_enabled": self.review_detections_enabled,
            "motion_enabled": self.motion_enabled,
            "detect_width": self.detect_width,
            "detect_height": self.detect_height,
            "detect_fps": self.detect_fps,
            "audio_listen": list(self.audio_listen),
            "motion_threshold": self.motion_threshold,
            "motion_contour_area": self.motion_contour_area,
            "improve_contrast": self.improve_contrast,
            "ptz_autotracker_enabled": self.ptz_autotracker_enabled,
            "record_retain_mode": self.record_retain_mode,
            "record_retain_days": self.record_retain_days,
        }


@dataclass(frozen=True, slots=True)
class CustomClassificationModel:
    """Custom classification model metadata from Frigate /api/config."""

    name: str
    enabled: bool = True
    threshold: float = 0.8
    classification_type: str = "attribute"  # "attribute" | "state"
    objects: tuple[str, ...] = ()
    attributes: tuple[str, ...] = ()


@dataclass(frozen=True, slots=True)
class RecognitionHit:
    """Last recognized face, license plate, or custom classification attribute."""

    value: str
    score: float = 0.0
    timestamp: float = 0.0
    event_id: str = ""
    camera: str = ""


@dataclass(slots=True)
class CameraLiveState:
    """Mutable MQTT-backed per-camera live state preserved across REST polls."""

    motion_active: bool = False
    last_motion_at: float = 0.0
    audio_dbfs: float | None = None
    audio_rms: float | None = None
    audio_detections: dict[str, bool] = field(default_factory=dict)
    object_counts: dict[str, int] = field(default_factory=dict)
    active_object_counts: dict[str, int] = field(default_factory=dict)
    zone_counts: dict[tuple[str, str], int] = field(default_factory=dict)
    zone_active_counts: dict[tuple[str, str], int] = field(default_factory=dict)
    last_face: RecognitionHit | None = None
    last_plate: RecognitionHit | None = None
    classifications: dict[str, RecognitionHit] = field(default_factory=dict)
    active_ptz_preset: str | None = None
    last_event_thumbnail_at: dict[str, float] = field(default_factory=dict)
    motion_threshold: int | None = None
    motion_contour_area: int | None = None
    improve_contrast: bool | None = None
    ptz_autotracker: bool | None = None


@dataclass(slots=True)
class FrigateLiveState:
    """Global live state preserved across coordinator REST refreshes."""

    frigate_online: bool | None = None
    cameras: dict[str, CameraLiveState] = field(default_factory=dict)

    def ensure_camera(self, camera: str) -> CameraLiveState:
        """Return or initialize mutable live state for a camera."""
        cam_state = self.cameras.get(camera)
        if cam_state is None:
            cam_state = CameraLiveState()
            self.cameras[camera] = cam_state
        return cam_state


@dataclass(frozen=True, slots=True)
class FrigateEvent:
    """Normalized Frigate detection event."""

    event_id: str
    camera: str
    label: str
    sub_label: str | None = None
    score: float = 0.0
    top_score: float = 0.0
    start_time: float = 0.0
    end_time: float | None = None
    has_clip: bool = False
    has_snapshot: bool = False
    retain_indefinitely: bool = False
    zones: tuple[str, ...] = ()
    description: str | None = None
    event_type: str = "object"
    audio_dbfs: float | None = None
    attributes: tuple[str, ...] = ()

    def to_dict(self) -> dict[str, Any]:
        """Serialize event metadata for HA WebSocket responses."""
        return {
            "id": self.event_id,
            "camera": self.camera,
            "label": self.label,
            "sub_label": self.sub_label,
            "score": self.score,
            "top_score": self.top_score,
            "start_time": self.start_time,
            "end_time": self.end_time,
            "has_clip": self.has_clip,
            "has_snapshot": self.has_snapshot,
            "retain_indefinitely": self.retain_indefinitely,
            "zones": list(self.zones),
            "description": self.description,
            "event_type": self.event_type,
            "audio_dbfs": self.audio_dbfs,
            "attributes": list(self.attributes),
        }


@dataclass(frozen=True, slots=True)
class FrigateReview:
    """Normalized Frigate 0.18 review item."""

    review_id: str
    camera: str
    severity: str
    start_time: float = 0.0
    end_time: float | None = None
    has_been_reviewed: bool = False
    objects: tuple[str, ...] = ()
    zones: tuple[str, ...] = ()
    summary: str | None = None

    def to_dict(self) -> dict[str, Any]:
        """Serialize review item for HA WebSocket responses."""
        return {
            "id": self.review_id,
            "camera": self.camera,
            "severity": self.severity,
            "start_time": self.start_time,
            "end_time": self.end_time,
            "has_been_reviewed": self.has_been_reviewed,
            "objects": list(self.objects),
            "zones": list(self.zones),
            "summary": self.summary,
        }


@dataclass(frozen=True, slots=True)
class BirdseyeConfig:
    """Sanitized Frigate birdseye configuration."""

    enabled: bool = True
    mode: str = "objects"
    restream: bool = False
    width: int = 1280
    height: int = 720

    def to_dict(self) -> dict[str, Any]:
        """Serialize birdseye configuration for HA WebSocket responses."""
        return {
            "enabled": self.enabled,
            "mode": self.mode,
            "restream": self.restream,
            "width": self.width,
            "height": self.height,
        }


@dataclass(frozen=True, slots=True)
class SemanticSearchConfig:
    """Sanitized Frigate semantic search configuration."""

    enabled: bool = False
    model: str = ""
    model_size: str = "small"

    def to_dict(self) -> dict[str, Any]:
        """Serialize semantic search configuration for HA WebSocket responses."""
        return {
            "enabled": self.enabled,
            "model": self.model,
            "model_size": self.model_size,
        }


@dataclass(frozen=True, slots=True)
class FrigateSearchResult:
    """Semantic search result wrapping a normalized FrigateEvent."""

    event: FrigateEvent
    search_distance: float | None = None
    search_source: str | None = None

    def to_dict(self) -> dict[str, Any]:
        """Serialize search result for HA WebSocket responses."""
        payload = self.event.to_dict()
        payload["search_distance"] = self.search_distance
        payload["search_source"] = self.search_source
        return payload


@dataclass(frozen=True, slots=True)
class FrigateConfigSummary:
    """Sanitized Frigate configuration summary (no RTSP credentials)."""

    version: str = "unknown"
    cameras: dict[str, CameraMetadata] = field(default_factory=dict)
    labels: tuple[str, ...] = ()
    zones: tuple[str, ...] = ()
    go2rtc_streams: tuple[str, ...] = ()
    birdseye: BirdseyeConfig = field(default_factory=BirdseyeConfig)
    semantic_search: SemanticSearchConfig = field(default_factory=SemanticSearchConfig)
    face_recognition_enabled: bool = False
    lpr_enabled: bool = False
    custom_classifications: dict[str, CustomClassificationModel] = field(
        default_factory=dict
    )


@dataclass(frozen=True, slots=True)
class FrigateStats:
    """Normalized Frigate system & camera runtime statistics."""

    service_uptime: float = 0.0
    detectors: dict[str, dict[str, Any]] = field(default_factory=dict)
    storage: dict[str, dict[str, Any]] = field(default_factory=dict)
    cameras: dict[str, dict[str, Any]] = field(default_factory=dict)
    raw_service_version: str = "unknown"
    latest_service_version: str | None = None

    def evaluate_disk_policy(
        self,
        min_free_disk_percent: float = DEFAULT_MIN_FREE_DISK_PERCENT,
        export_retention_days: int = DEFAULT_EXPORT_RETENTION_DAYS,
        *,
        fail_closed: bool = True,
    ) -> dict[str, Any]:
        """Evaluate storage mounts against the export disk-protection policy."""
        threshold, retention_days = clamp_disk_policy(
            min_free_disk_percent, export_retention_days
        )
        min_free_observed: float | None = None
        critical_mount: str | None = None

        for mount, stats in self.storage.items():
            total = _as_float(stats.get("total"), default=math.nan)
            if not math.isfinite(total) or total <= 0:
                continue
            raw_free = stats.get("free")
            if raw_free is not None:
                free = _as_float(raw_free, default=math.nan)
            else:
                used = _as_float(stats.get("used"), default=math.nan)
                free = total - used if math.isfinite(used) else math.nan
            if not math.isfinite(free):
                continue
            free = max(0.0, free)
            free_pct = max(0.0, min(100.0, (free / total) * 100.0))
            if min_free_observed is None or free_pct < min_free_observed:
                min_free_observed = free_pct
                critical_mount = mount

        blocked_reason: str | None = None
        if min_free_observed is None:
            exports_blocked = bool(fail_closed)
            if exports_blocked:
                blocked_reason = "no_valid_storage_metrics"
        elif min_free_observed < threshold:
            exports_blocked = True
            blocked_reason = "disk_space_low"
        else:
            exports_blocked = False

        return {
            "min_free_disk_percent": threshold,
            "export_retention_days": retention_days,
            "min_free_percent_observed": (
                round(min_free_observed, 1) if min_free_observed is not None else None
            ),
            "critical_mount": critical_mount,
            "exports_blocked": exports_blocked,
            "blocked_reason": blocked_reason,
        }

    def to_dict(self) -> dict[str, Any]:
        """Serialize stats for HA WebSocket responses."""
        return {
            "service_uptime": self.service_uptime,
            "version": self.raw_service_version,
            "latest_version": self.latest_service_version,
            "detectors": self.detectors,
            "storage": self.storage,
            "cameras": self.cameras,
        }


def clamp_disk_policy(
    min_free_disk_percent: Any,
    export_retention_days: Any,
) -> tuple[float, int]:
    """Clamp disk protection threshold (1..50%) and export retention (1..365d)."""
    try:
        raw_min = float(min_free_disk_percent)
    except (TypeError, ValueError):
        raw_min = DEFAULT_MIN_FREE_DISK_PERCENT
    if not math.isfinite(raw_min):
        raw_min = DEFAULT_MIN_FREE_DISK_PERCENT
    try:
        raw_days = int(export_retention_days)
    except (TypeError, ValueError, OverflowError):
        raw_days = DEFAULT_EXPORT_RETENTION_DAYS

    clamped_min = round(
        max(MIN_FREE_DISK_PERCENT_MIN, min(raw_min, MIN_FREE_DISK_PERCENT_MAX)),
        1,
    )
    clamped_days = max(
        MIN_EXPORT_RETENTION_DAYS, min(raw_days, MAX_EXPORT_RETENTION_DAYS)
    )
    return clamped_min, clamped_days


def _as_float(value: Any, default: float = 0.0) -> float:
    try:
        parsed = float(value) if value is not None else default
    except (TypeError, ValueError):
        return default
    return parsed if math.isfinite(parsed) else default


def _as_optional_float(value: Any) -> float | None:
    if value is None:
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _as_str_tuple(value: Any) -> tuple[str, ...]:
    if not isinstance(value, (list, tuple, set)):
        return ()
    return tuple(str(item) for item in value if item is not None)


def _as_int(value: Any, default: int = 0) -> int:
    try:
        return int(value) if value is not None else default
    except (TypeError, ValueError, OverflowError):
        return default


def normalize_frigate_version(raw: str | None) -> str | None:
    """Normalize a Frigate version string (strips commit hash suffixes like -cfa08c5)."""
    if not isinstance(raw, str):
        return None
    cleaned = raw.strip().lstrip("v")
    if not cleaned or cleaned.lower() == "unknown":
        return None
    return re.sub(r"-[0-9a-fA-F]{6,}$", "", cleaned)


def _clamp_unit(value: float) -> float:
    return round(max(0.0, min(1.0, value)), 6)


def _parse_zone_coordinates(raw: Any) -> tuple[tuple[float, float], ...]:
    """Parse CSV string or nested coordinate list and clamp points to [0.0, 1.0]."""
    if isinstance(raw, str):
        tokens = [tok.strip() for tok in raw.split(",") if tok.strip()]
        nums: list[float] = []
        for tok in tokens:
            try:
                val = float(tok)
            except (TypeError, ValueError):
                return ()
            if not math.isfinite(val):
                return ()
            nums.append(_clamp_unit(val))
        pair_count = len(nums) // 2
        return tuple((nums[i * 2], nums[i * 2 + 1]) for i in range(pair_count))

    if isinstance(raw, (list, tuple)):
        if raw and all(isinstance(item, (list, tuple)) and len(item) >= 2 for item in raw):
            points: list[tuple[float, float]] = []
            for item in raw:
                try:
                    x = float(item[0])
                    y = float(item[1])
                except (TypeError, ValueError):
                    continue
                if math.isfinite(x) and math.isfinite(y):
                    points.append((_clamp_unit(x), _clamp_unit(y)))
            return tuple(points)

        flat: list[float] = []
        for item in raw:
            try:
                val = float(item)
            except (TypeError, ValueError):
                continue
            if math.isfinite(val):
                flat.append(_clamp_unit(val))
        pair_count = len(flat) // 2
        return tuple((flat[i * 2], flat[i * 2 + 1]) for i in range(pair_count))

    return ()


def _parse_zone_color(raw: Any) -> tuple[int, int, int]:
    """Parse RGB zone color tuple clamped to [0, 255] with safe default."""
    if isinstance(raw, (list, tuple)) and len(raw) >= 3:
        channels: list[int] = []
        for item in raw[:3]:
            try:
                val = float(item)
            except (TypeError, ValueError):
                return (31, 119, 180)
            if not math.isfinite(val):
                return (31, 119, 180)
            channels.append(max(0, min(255, int(round(val)))))
        return (channels[0], channels[1], channels[2])
    return (31, 119, 180)


def parse_camera_metadata(name: str, raw: dict[str, Any]) -> CameraMetadata:
    """Parse a single camera block from Frigate /api/config."""
    detect_cfg = raw.get("detect") or {}
    record_cfg = raw.get("record") or {}
    retain_cfg = record_cfg.get("retain") or {}
    snapshots_cfg = raw.get("snapshots") or {}
    audio_cfg = raw.get("audio") or {}
    objects_cfg = raw.get("objects") or {}
    zones_cfg = raw.get("zones") or {}
    onvif_cfg = raw.get("onvif") or {}
    autotracking_cfg = onvif_cfg.get("autotracking") or {}
    review_cfg = raw.get("review") or {}
    review_alerts_cfg = review_cfg.get("alerts") or {}
    review_detections_cfg = review_cfg.get("detections") or {}
    motion_cfg = raw.get("motion") or {}

    zone_defs: list[ZoneDefinition] = []
    if isinstance(zones_cfg, dict):
        for zone_name in sorted(str(z) for z in zones_cfg):
            z_raw = zones_cfg.get(zone_name)
            z_dict = z_raw if isinstance(z_raw, dict) else {}
            zone_defs.append(
                ZoneDefinition(
                    name=zone_name,
                    points=_parse_zone_coordinates(z_dict.get("coordinates")),
                    color=_parse_zone_color(z_dict.get("color")),
                    objects=_as_str_tuple(z_dict.get("objects")),
                )
            )
    zone_objects: dict[str, tuple[str, ...]] = {
        zd.name: zd.objects for zd in zone_defs
    }

    autotracking_enabled = bool(autotracking_cfg.get("enabled", False))
    ptz = PtzCapabilities(
        pan_tilt=bool(onvif_cfg.get("host")),
        zoom=bool(onvif_cfg.get("host")),
        autotracking=autotracking_enabled,
        presets=(),
    )
    retain_mode_raw = retain_cfg.get("mode") if isinstance(retain_cfg, dict) else None
    retain_days_raw = retain_cfg.get("days") if isinstance(retain_cfg, dict) else None
    return CameraMetadata(
        name=name,
        enabled=bool(raw.get("enabled", True)),
        detect_enabled=bool(detect_cfg.get("enabled", True)),
        record_enabled=bool(record_cfg.get("enabled", False)),
        snapshots_enabled=bool(snapshots_cfg.get("enabled", False)),
        audio_enabled=bool(audio_cfg.get("enabled", False)),
        zones=tuple(zd.name for zd in zone_defs),
        zone_definitions=tuple(zone_defs),
        objects_track=_as_str_tuple(objects_cfg.get("track")),
        ptz=ptz,
        review_alerts_enabled=bool(review_alerts_cfg.get("enabled", True)),
        review_detections_enabled=bool(review_detections_cfg.get("enabled", True)),
        motion_enabled=bool(motion_cfg.get("enabled", True)),
        zone_objects=zone_objects,
        detect_width=max(0, _as_int(detect_cfg.get("width"), 0)),
        detect_height=max(0, _as_int(detect_cfg.get("height"), 0)),
        detect_fps=max(0, _as_int(detect_cfg.get("fps"), 0)),
        audio_listen=_as_str_tuple(audio_cfg.get("listen")),
        motion_threshold=max(1, min(255, _as_int(motion_cfg.get("threshold"), 25))),
        motion_contour_area=max(
            1, min(1000, _as_int(motion_cfg.get("contour_area"), 10))
        ),
        improve_contrast=bool(motion_cfg.get("improve_contrast", False)),
        ptz_autotracker_enabled=autotracking_enabled,
        record_retain_mode=(
            str(retain_mode_raw) if retain_mode_raw is not None else None
        ),
        record_retain_days=_as_optional_float(retain_days_raw),
    )


def parse_config_summary(
    raw: dict[str, Any],
    *,
    version: str = "unknown",
    stats: FrigateStats | None = None,
) -> FrigateConfigSummary:
    """Parse Frigate /api/config into a sanitized summary."""
    raw_cameras = raw.get("cameras") or {}
    cameras: dict[str, CameraMetadata] = {}
    all_labels: set[str] = set()
    all_zones: set[str] = set()

    for cam_name, cam_raw in raw_cameras.items():
        if not isinstance(cam_raw, dict):
            continue
        meta = parse_camera_metadata(str(cam_name), cam_raw)
        if stats and meta.name in stats.cameras:
            cam_stat = stats.cameras[meta.name]
            meta = replace(
                meta,
                camera_fps=_as_float(cam_stat.get("camera_fps")),
                detection_fps=_as_float(cam_stat.get("detection_fps")),
            )
        cameras[meta.name] = meta
        all_labels.update(meta.objects_track)
        all_zones.update(meta.zones)

    go2rtc_raw = (raw.get("go2rtc") or {}).get("streams") or {}
    go2rtc_streams = tuple(sorted(str(k) for k in go2rtc_raw))

    birdseye_raw: dict[str, Any] = raw_bird if isinstance(raw_bird := raw.get("birdseye"), dict) else {}
    birdseye = BirdseyeConfig(
        enabled=bool(birdseye_raw.get("enabled", True)),
        mode=str(birdseye_raw.get("mode", "objects") or "objects").lower(),
        restream=bool(birdseye_raw.get("restream", False)),
        width=int(birdseye_raw.get("width") or 1280),
        height=int(birdseye_raw.get("height") or 720),
    )

    search_raw: dict[str, Any] = (
        raw_search
        if isinstance(raw_search := raw.get("semantic_search"), dict)
        else {}
    )
    semantic_search = SemanticSearchConfig(
        enabled=bool(search_raw.get("enabled", False)),
        model=str(search_raw.get("model") or ""),
        model_size=str(search_raw.get("model_size") or "small"),
    )

    face_raw: dict[str, Any] = (
        raw_face
        if isinstance(raw_face := raw.get("face_recognition"), dict)
        else {}
    )
    lpr_raw: dict[str, Any] = raw_lpr if isinstance(raw_lpr := raw.get("lpr"), dict) else {}

    classification_raw: dict[str, Any] = (
        raw_cls if isinstance(raw_cls := raw.get("classification"), dict) else {}
    )
    custom_raw: dict[str, Any] = (
        raw_custom
        if isinstance(raw_custom := classification_raw.get("custom"), dict)
        else {}
    )
    custom_classifications: dict[str, CustomClassificationModel] = {}
    for model_name, model_cfg in custom_raw.items():
        if not isinstance(model_cfg, dict):
            continue
        obj_cfg = (
            model_cfg.get("object_config")
            if isinstance(model_cfg.get("object_config"), dict)
            else {}
        )
        state_cfg = (
            model_cfg.get("state_config")
            if isinstance(model_cfg.get("state_config"), dict)
            else {}
        )
        if obj_cfg:
            cls_type = str(obj_cfg.get("classification_type") or "attribute")
            objects = _as_str_tuple(obj_cfg.get("objects"))
        elif state_cfg:
            cls_type = "state"
            objects = _as_str_tuple(state_cfg.get("objects"))
        else:
            cls_type = str(model_cfg.get("classification_type") or "attribute")
            objects = _as_str_tuple(model_cfg.get("objects"))
        custom_classifications[str(model_name)] = CustomClassificationModel(
            name=str(model_name),
            enabled=bool(model_cfg.get("enabled", True)),
            threshold=_as_float(model_cfg.get("threshold"), default=0.8),
            classification_type=cls_type,
            objects=objects,
            attributes=_as_str_tuple(model_cfg.get("attributes")),
        )

    return FrigateConfigSummary(
        version=version or str(raw.get("version") or "unknown"),
        cameras=cameras,
        labels=tuple(sorted(all_labels)),
        zones=tuple(sorted(all_zones)),
        go2rtc_streams=go2rtc_streams,
        birdseye=birdseye,
        semantic_search=semantic_search,
        face_recognition_enabled=bool(face_raw.get("enabled", False)),
        lpr_enabled=bool(lpr_raw.get("enabled", False)),
        custom_classifications=custom_classifications,
    )


def _extract_event_attributes(raw: dict[str, Any], data: dict[str, Any]) -> tuple[str, ...]:
    """Extract deduplicated non-empty attribute tags from Frigate event payloads."""
    collected: list[str] = []
    seen: set[str] = set()

    def _add(val: Any) -> None:
        if val is None or isinstance(val, bool):
            return
        text = str(val).strip()
        if text and text not in seen:
            seen.add(text)
            collected.append(text)

    for source in (data.get("attributes"), raw.get("attributes")):
        if isinstance(source, dict):
            for key, val in source.items():
                if isinstance(val, bool):
                    if val:
                        _add(key)
                elif val is not None and str(val).strip():
                    _add(val)
                else:
                    _add(key)
        elif isinstance(source, (list, tuple, set)):
            for item in source:
                _add(item)

    return tuple(collected)


def parse_event(raw: dict[str, Any]) -> FrigateEvent:
    """Parse a Frigate event JSON object."""
    data: dict[str, Any] = raw_data if isinstance(raw_data := raw.get("data"), dict) else {}
    sub_label_raw = raw.get("sub_label")
    if isinstance(sub_label_raw, list) and sub_label_raw:
        sub_label = str(sub_label_raw[0])
    elif sub_label_raw is not None:
        sub_label = str(sub_label_raw)
    else:
        sub_label = None

    label = str(raw.get("label", ""))
    raw_dbfs = _as_optional_float(data.get("dbfs", raw.get("dbfs")))
    audio_dbfs: float | None = None
    if raw_dbfs is not None and math.isfinite(raw_dbfs):
        audio_dbfs = max(-120.0, min(0.0, raw_dbfs))

    raw_type = str(data.get("type") or raw.get("type") or "object").strip().lower()
    if label.lower() in AUDIO_EVENT_LABELS or audio_dbfs is not None:
        event_type = "audio"
    elif raw_type in ("object", "audio"):
        event_type = raw_type
    else:
        event_type = "object"

    return FrigateEvent(
        event_id=str(raw.get("id", "")),
        camera=str(raw.get("camera", "")),
        label=label,
        sub_label=sub_label,
        score=_as_float(data.get("score", raw.get("score"))),
        top_score=_as_float(data.get("top_score", raw.get("top_score"))),
        start_time=_as_float(raw.get("start_time")),
        end_time=_as_optional_float(raw.get("end_time")),
        has_clip=bool(raw.get("has_clip", False)),
        has_snapshot=bool(raw.get("has_snapshot", False)),
        retain_indefinitely=bool(raw.get("retain_indefinitely", False)),
        zones=_as_str_tuple(raw.get("zones")),
        description=(
            str(data["description"]) if data.get("description") is not None else None
        ),
        event_type=event_type,
        audio_dbfs=audio_dbfs,
        attributes=_extract_event_attributes(raw, data),
    )


def parse_review(raw: dict[str, Any]) -> FrigateReview:
    """Parse a Frigate review JSON object."""
    data: dict[str, Any] = raw_data if isinstance(raw_data := raw.get("data"), dict) else {}
    return FrigateReview(
        review_id=str(raw.get("id", "")),
        camera=str(raw.get("camera", "")),
        severity=str(raw.get("severity", "detection")),
        start_time=_as_float(raw.get("start_time")),
        end_time=_as_optional_float(raw.get("end_time")),
        has_been_reviewed=bool(raw.get("has_been_reviewed", False)),
        objects=_as_str_tuple(data.get("objects")),
        zones=_as_str_tuple(data.get("zones")),
        summary=(
            str(data["metadata"]["summary"])
            if isinstance(data.get("metadata"), dict)
            and data["metadata"].get("summary") is not None
            else None
        ),
    )


def parse_stats(raw: dict[str, Any]) -> FrigateStats:
    """Parse Frigate /api/stats JSON object."""
    service: dict[str, Any] = raw_svc if isinstance(raw_svc := raw.get("service"), dict) else {}
    detectors_raw: dict[str, Any] = raw_det if isinstance(raw_det := raw.get("detectors"), dict) else {}
    storage_raw: dict[str, Any] = raw_sto if isinstance(raw_sto := service.get("storage"), dict) else {}
    cameras_raw: dict[str, Any] = raw_cam if isinstance(raw_cam := raw.get("cameras"), dict) else {}

    raw_latest = service.get("latest_version")
    latest_version = (
        str(raw_latest).strip()
        if isinstance(raw_latest, str) and raw_latest.strip()
        else None
    )

    return FrigateStats(
        service_uptime=_as_float(service.get("uptime")),
        detectors={
            str(k): dict(v) for k, v in detectors_raw.items() if isinstance(v, dict)
        },
        storage={
            str(k): dict(v) for k, v in storage_raw.items() if isinstance(v, dict)
        },
        cameras={
            str(k): dict(v) for k, v in cameras_raw.items() if isinstance(v, dict)
        },
        raw_service_version=str(service.get("version", "unknown")),
        latest_service_version=latest_version,
    )


@dataclass(frozen=True, slots=True)
class FrigateExport:
    """Normalized Frigate clip export metadata from /api/exports."""

    export_id: str
    camera: str
    name: str
    date: float = 0.0
    video_path: str = ""
    thumb_path: str = ""
    in_progress: bool = False
    export_case: str | None = None

    @property
    def filename(self) -> str:
        """Return basename of video_path if available."""
        if not self.video_path:
            return ""
        return PurePosixPath(self.video_path).name

    def to_dict(self) -> dict[str, Any]:
        """Serialize export metadata for HA WebSocket responses."""
        return {
            "id": self.export_id,
            "camera": self.camera,
            "name": self.name,
            "date": self.date,
            "in_progress": self.in_progress,
            "export_case": self.export_case,
        }


def parse_export(raw: dict[str, Any]) -> FrigateExport:
    """Parse a Frigate /api/exports item defensively."""
    raw_case = raw.get("export_case")
    return FrigateExport(
        export_id=str(raw.get("id", "")),
        camera=str(raw.get("camera", "")),
        name=str(raw.get("name", "")),
        date=_as_float(raw.get("date")),
        video_path=str(raw.get("video_path") or ""),
        thumb_path=str(raw.get("thumb_path") or ""),
        in_progress=bool(raw.get("in_progress", False)),
        export_case=str(raw_case) if raw_case is not None else None,
    )
