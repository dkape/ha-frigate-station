"""DataUpdateCoordinator for Frigate Station."""

from __future__ import annotations

import asyncio
import inspect
import logging
import math
import time
from dataclasses import dataclass, field, replace
from datetime import timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import FrigateApiClient, FrigateApiError
from .const import (
    COORDINATOR_UPDATE_INTERVAL_SECONDS,
    DEFAULT_AUTO_CLEANUP_EXPORTS,
    DEFAULT_EXPORT_RETENTION_DAYS,
    DEFAULT_MIN_FREE_DISK_PERCENT,
    DOMAIN,
    EXPORT_CLEANUP_INTERVAL_SECONDS,
    MAX_EXPORTS_DELETE_BATCH,
)
from .models import (
    CameraMetadata,
    FrigateConfigSummary,
    FrigateEvent,
    FrigateLiveState,
    FrigateReview,
    FrigateStats,
    RecognitionHit,
    clamp_disk_policy,
)

_LOGGER = logging.getLogger(__name__)


@dataclass(slots=True)
class FrigateStationData:
    """Snapshot of Frigate state held by the coordinator."""

    config: FrigateConfigSummary = field(default_factory=FrigateConfigSummary)
    stats: FrigateStats = field(default_factory=FrigateStats)
    recent_events: list[FrigateEvent] = field(default_factory=list)
    recent_reviews: list[FrigateReview] = field(default_factory=list)

    @property
    def allowed_cameras(self) -> frozenset[str]:
        """Return the set of configured camera names."""
        return frozenset(self.config.cameras.keys())

    @property
    def allowed_zones(self) -> frozenset[str]:
        """Return the set of configured zone names across all cameras."""
        return frozenset(self.config.zones)

    @property
    def allowed_go2rtc_streams(self) -> frozenset[str]:
        """Return allowlisted go2rtc stream names (configured streams plus cameras)."""
        base = frozenset(self.config.go2rtc_streams) | self.allowed_cameras
        if self.config.birdseye.enabled and self.config.birdseye.restream:
            return base | frozenset({"birdseye"})
        return base


class FrigateStationCoordinator(DataUpdateCoordinator[FrigateStationData]):
    """Coordinates periodic polling of Frigate config, stats, events, and reviews."""

    def __init__(
        self,
        hass: HomeAssistant,
        client: FrigateApiClient,
        *,
        update_interval_seconds: int = COORDINATOR_UPDATE_INTERVAL_SECONDS,
        export_retention_days: int = DEFAULT_EXPORT_RETENTION_DAYS,
        auto_cleanup_exports: bool = DEFAULT_AUTO_CLEANUP_EXPORTS,
    ) -> None:
        super().__init__(
            hass,
            _LOGGER,
            name=DOMAIN,
            update_interval=timedelta(seconds=update_interval_seconds),
        )
        self.client = client
        self.live_state = FrigateLiveState()
        _, self.export_retention_days = clamp_disk_policy(
            DEFAULT_MIN_FREE_DISK_PERCENT,
            export_retention_days,
        )
        self.auto_cleanup_exports: bool = bool(auto_cleanup_exports)
        self._cleanup_task: asyncio.Task[None] | None = None
        self.last_cleanup_at: float | None = None
        self.last_cleanup_deleted_count: int = 0

    def _reconcile_live_state(
        self, config: FrigateConfigSummary, stats: FrigateStats
    ) -> None:
        """Synchronize non-volatile config/stats fields into live_state without erasing MQTT state."""
        for name, meta in config.cameras.items():
            cam_live = self.live_state.ensure_camera(name)
            cam_live.motion_threshold = meta.motion_threshold
            cam_live.motion_contour_area = meta.motion_contour_area
            cam_live.improve_contrast = meta.improve_contrast
            cam_live.ptz_autotracker = meta.ptz_autotracker_enabled

            cam_stat = stats.cameras.get(name)
            if isinstance(cam_stat, dict):
                raw_dbfs = cam_stat.get("audio_dBFS")
                if raw_dbfs is not None:
                    try:
                        val_dbfs = float(raw_dbfs)
                        if math.isfinite(val_dbfs):
                            cam_live.audio_dbfs = val_dbfs
                    except (TypeError, ValueError):
                        pass
                raw_rms = cam_stat.get("audio_rms")
                if raw_rms is not None:
                    try:
                        val_rms = float(raw_rms)
                        if math.isfinite(val_rms):
                            cam_live.audio_rms = val_rms
                    except (TypeError, ValueError):
                        pass

    async def _async_update_data(self) -> FrigateStationData:
        """Fetch latest Frigate config, stats, recent events, and reviews."""
        try:
            stats = await self.client.async_get_stats()
            config = await self.client.async_get_config(include_stats=False)
            # Merge live FPS stats into camera metadata when available

            enriched_cameras: dict[str, CameraMetadata] = {}
            for name, meta in config.cameras.items():
                cam_stat = stats.cameras.get(name, {})
                enriched_cameras[name] = replace(
                    meta,
                    camera_fps=float(cam_stat.get("camera_fps", meta.camera_fps) or 0.0),
                    detection_fps=float(
                        cam_stat.get("detection_fps", meta.detection_fps) or 0.0
                    ),
                )
            enriched_config = replace(config, cameras=enriched_cameras)
            if enriched_config.custom_classifications:
                fetch_attrs = getattr(
                    self.client, "async_get_classification_attributes", None
                )
                attrs_by_model: Any = {}
                if callable(fetch_attrs):
                    try:
                        maybe_attrs = fetch_attrs()
                        if inspect.isawaitable(maybe_attrs):
                            attrs_by_model = await maybe_attrs
                    except (FrigateApiError, TypeError):
                        attrs_by_model = {}
                if isinstance(attrs_by_model, dict) and attrs_by_model:
                    enriched_classifications = {
                        m_name: (
                            replace(
                                model,
                                attributes=tuple(
                                    str(attr) for attr in attrs_by_model[m_name]
                                ),
                            )
                            if m_name in attrs_by_model
                            and isinstance(attrs_by_model[m_name], (list, tuple))
                            else model
                        )
                        for m_name, model in enriched_config.custom_classifications.items()
                    }
                    enriched_config = replace(
                        enriched_config,
                        custom_classifications=enriched_classifications,
                    )
            recent_events = await self.client.async_get_events(limit=25)
            recent_reviews = await self.client.async_get_reviews(limit=25)
        except FrigateApiError as err:
            raise UpdateFailed(f"Error communicating with Frigate: {err}") from err

        self._reconcile_live_state(enriched_config, stats)

        return FrigateStationData(
            config=enriched_config,
            stats=stats,
            recent_events=recent_events,
            recent_reviews=recent_reviews,
        )

    def start_auto_cleanup(self, entry: ConfigEntry | None = None) -> None:
        """Start the periodic background export cleanup task when explicitly opted in."""
        if not self.auto_cleanup_exports:
            return
        if self._cleanup_task is not None and not self._cleanup_task.done():
            return
        task_name = "frigate_station_export_cleanup"
        if entry is not None and callable(
            getattr(entry, "async_create_background_task", None)
        ):
            self._cleanup_task = entry.async_create_background_task(
                self.hass,
                self._auto_cleanup_loop(),
                task_name,
            )
            return
        create_bg: Any = getattr(self.hass, "async_create_background_task", None)
        if callable(create_bg):
            self._cleanup_task = create_bg(
                self._auto_cleanup_loop(),
                name=task_name,
            )
            return
        self._cleanup_task = asyncio.create_task(
            self._auto_cleanup_loop(),
            name=task_name,
        )

    @callback
    def stop_auto_cleanup(self) -> None:
        """Stop the periodic background export cleanup task."""
        if self._cleanup_task is not None and not self._cleanup_task.done():
            self._cleanup_task.cancel()
        self._cleanup_task = None

    async def _auto_cleanup_loop(self) -> None:
        """Periodically clean up expired exports outside _async_update_data."""
        try:
            while self.auto_cleanup_exports:
                await asyncio.sleep(EXPORT_CLEANUP_INTERVAL_SECONDS)
                if not self.auto_cleanup_exports:
                    break
                await self.async_cleanup_expired_exports()
        except asyncio.CancelledError:
            return

    async def async_cleanup_expired_exports(
        self, retention_days: int | None = None
    ) -> int:
        """Delete completed exports older than retention_days in bounded batches when opted in."""
        if not self.auto_cleanup_exports:
            return 0
        get_exports = getattr(self.client, "async_get_exports", None)
        delete_exports = getattr(self.client, "async_delete_exports", None)
        if not callable(get_exports) or not callable(delete_exports):
            return 0

        _, clamped_days = clamp_disk_policy(
            DEFAULT_MIN_FREE_DISK_PERCENT,
            self.export_retention_days if retention_days is None else retention_days,
        )
        cutoff = time.time() - (clamped_days * 86400)
        deleted_total = 0
        try:
            maybe_exports = get_exports()
            exports = (
                await maybe_exports
                if inspect.isawaitable(maybe_exports)
                else maybe_exports
            )
            if not isinstance(exports, (list, tuple)):
                return 0
            expired_ids = [
                e.export_id
                for e in exports
                if not getattr(e, "in_progress", True)
                and bool(getattr(e, "export_id", ""))
                and isinstance(getattr(e, "date", None), (int, float))
                and math.isfinite(e.date)
                and e.date > 0
                and e.date < cutoff
            ]
            for idx in range(0, len(expired_ids), MAX_EXPORTS_DELETE_BATCH):
                batch = expired_ids[idx : idx + MAX_EXPORTS_DELETE_BATCH]
                maybe_del = delete_exports(batch)
                if inspect.isawaitable(maybe_del):
                    await maybe_del
                deleted_total += len(batch)
            self.last_cleanup_at = time.time()
            self.last_cleanup_deleted_count = deleted_total
        except FrigateApiError as err:
            _LOGGER.warning("Automatic export cleanup failed: %s", err)
        return deleted_total

    @callback
    def async_apply_mqtt_stats(self, stats: FrigateStats) -> None:
        """Apply live MQTT stats update into coordinator state without REST polling."""
        if self.data is None:
            return
        updated_cameras = dict(self.data.config.cameras)
        for name, meta in updated_cameras.items():
            cam_stat = stats.cameras.get(name)
            if isinstance(cam_stat, dict):
                updated_cameras[name] = replace(
                    meta,
                    camera_fps=float(cam_stat.get("camera_fps", meta.camera_fps) or 0.0),
                    detection_fps=float(
                        cam_stat.get("detection_fps", meta.detection_fps) or 0.0
                    ),
                )
        updated_config = replace(self.data.config, cameras=updated_cameras)
        self._reconcile_live_state(updated_config, stats)
        self.async_set_updated_data(
            FrigateStationData(
                config=updated_config,
                stats=stats,
                recent_events=list(self.data.recent_events),
                recent_reviews=list(self.data.recent_reviews),
            )
        )

    @callback
    def async_apply_mqtt_event(
        self, event: FrigateEvent, *, event_type: str = "update"
    ) -> None:
        """Upsert a live MQTT event into the coordinator ring buffer (max 50)."""
        if self.data is None or not event.event_id:
            return
        if event.camera and event.label and event_type != "delete":
            cam_live = self.live_state.ensure_camera(event.camera)
            cam_live.last_event_thumbnail_at[event.label] = (
                event.start_time if event.start_time > 0 else time.time()
            )
            if event.sub_label:
                hit = RecognitionHit(
                    value=event.sub_label,
                    score=event.score,
                    timestamp=event.start_time if event.start_time > 0 else time.time(),
                    event_id=event.event_id,
                    camera=event.camera,
                )
                if event.label == "person":
                    cam_live.last_face = hit
                elif event.label == "car":
                    cam_live.last_plate = hit

        events = [e for e in self.data.recent_events if e.event_id != event.event_id]
        if event_type != "delete":
            events.insert(0, event)
        self.async_set_updated_data(
            FrigateStationData(
                config=self.data.config,
                stats=self.data.stats,
                recent_events=events[:50],
                recent_reviews=list(self.data.recent_reviews),
            )
        )

    @callback
    def async_apply_mqtt_review(
        self, review: FrigateReview, *, review_type: str = "update"
    ) -> None:
        """Upsert a live MQTT review into the coordinator ring buffer (max 50)."""
        if self.data is None or not review.review_id:
            return
        reviews = [r for r in self.data.recent_reviews if r.review_id != review.review_id]
        if review_type != "delete":
            reviews.insert(0, review)
        self.async_set_updated_data(
            FrigateStationData(
                config=self.data.config,
                stats=self.data.stats,
                recent_events=list(self.data.recent_events),
                recent_reviews=reviews[:50],
            )
        )

    @callback
    def async_apply_mqtt_camera_state(
        self, camera: str, feature: str, value: bool | str | int
    ) -> None:
        """Update a single camera feature or birdseye state from MQTT or toggle API."""
        if self.data is None:
            return

        if feature == "birdseye_mode" and isinstance(value, str):
            updated_birdseye = replace(self.data.config.birdseye, mode=value.lower())
            self.async_set_updated_data(
                FrigateStationData(
                    config=replace(self.data.config, birdseye=updated_birdseye),
                    stats=self.data.stats,
                    recent_events=list(self.data.recent_events),
                    recent_reviews=list(self.data.recent_reviews),
                )
            )
            return

        if camera == "*" and feature == "birdseye" and isinstance(value, bool):
            updated_birdseye = replace(self.data.config.birdseye, enabled=value)
            self.async_set_updated_data(
                FrigateStationData(
                    config=replace(self.data.config, birdseye=updated_birdseye),
                    stats=self.data.stats,
                    recent_events=list(self.data.recent_events),
                    recent_reviews=list(self.data.recent_reviews),
                )
            )
            return

        meta = self.data.config.cameras.get(camera)
        if meta is None:
            return

        updated_meta: CameraMetadata | None = None
        if feature in {"motion_threshold", "motion_contour_area"} and isinstance(
            value, int
        ) and not isinstance(value, bool):
            cam_live = self.live_state.ensure_camera(camera)
            if feature == "motion_threshold":
                cam_live.motion_threshold = value
                updated_meta = replace(meta, motion_threshold=value)
            else:
                cam_live.motion_contour_area = value
                updated_meta = replace(meta, motion_contour_area=value)
        elif feature == "ptz_autotracker" and isinstance(value, bool):
            cam_live = self.live_state.ensure_camera(camera)
            cam_live.ptz_autotracker = value
            updated_meta = replace(
                meta,
                ptz_autotracker_enabled=value,
                ptz=replace(meta.ptz, autotracking=value),
            )
        else:
            field_map = {
                "enabled": "enabled",
                "detect": "detect_enabled",
                "recordings": "record_enabled",
                "snapshots": "snapshots_enabled",
                "audio": "audio_enabled",
                "motion": "motion_enabled",
                "review_alerts": "review_alerts_enabled",
                "review_detections": "review_detections_enabled",
                "improve_contrast": "improve_contrast",
            }
            attr = field_map.get(feature)
            if attr is None or not isinstance(value, bool):
                return
            if feature == "improve_contrast":
                self.live_state.ensure_camera(camera).improve_contrast = value
            updated_meta = replace(meta, **{attr: value})

        updated_cameras = dict(self.data.config.cameras)
        updated_cameras[camera] = updated_meta
        self.async_set_updated_data(
            FrigateStationData(
                config=replace(self.data.config, cameras=updated_cameras),
                stats=self.data.stats,
                recent_events=list(self.data.recent_events),
                recent_reviews=list(self.data.recent_reviews),
            )
        )

    @callback
    def async_set_availability(self, online: bool) -> None:
        """Update global Frigate MQTT availability state."""
        self.live_state.frigate_online = bool(online)

    @callback
    def async_apply_live_motion(self, camera: str, active: bool) -> None:
        """Update live MQTT motion state for a camera."""
        cam_live = self.live_state.ensure_camera(camera)
        is_active = bool(active)
        cam_live.motion_active = is_active
        if is_active:
            cam_live.last_motion_at = time.time()

    @callback
    def async_apply_live_audio_level(
        self, camera: str, metric: str, value: float
    ) -> None:
        """Update live MQTT audio dBFS/rms level for a camera."""
        cam_live = self.live_state.ensure_camera(camera)
        if metric == "dBFS":
            cam_live.audio_dbfs = value
        elif metric == "rms":
            cam_live.audio_rms = value

    @callback
    def async_apply_live_audio_detection(
        self, camera: str, sound: str, active: bool
    ) -> None:
        """Update live MQTT audio sound classification detection for a camera."""
        self.live_state.ensure_camera(camera).audio_detections[sound] = bool(active)

    @callback
    def async_apply_live_object_count(
        self, camera: str, label: str, count: int, *, active: bool = False
    ) -> None:
        """Update live MQTT total or active object count for a camera."""
        cam_live = self.live_state.ensure_camera(camera)
        bounded = max(0, int(count))
        if active:
            cam_live.active_object_counts[label] = bounded
        else:
            cam_live.object_counts[label] = bounded

    @callback
    def async_apply_live_zone_count(
        self, zone: str, label: str, count: int, *, active: bool = False
    ) -> list[str]:
        """Update live MQTT zone object count across all cameras configuring that zone."""
        if self.data is None:
            return []
        bounded = max(0, int(count))
        affected: list[str] = []
        for cam_name, meta in self.data.config.cameras.items():
            if zone in meta.zones:
                cam_live = self.live_state.ensure_camera(cam_name)
                if active:
                    cam_live.zone_active_counts[(zone, label)] = bounded
                else:
                    cam_live.zone_counts[(zone, label)] = bounded
                affected.append(cam_name)
        return affected

    @callback
    def async_apply_live_recognition(
        self,
        camera: str,
        kind: str,
        hit: RecognitionHit,
        *,
        model: str | None = None,
    ) -> None:
        """Update last recognized face, license plate, or custom classification hit."""
        cam_live = self.live_state.ensure_camera(camera)
        if kind == "face":
            cam_live.last_face = hit
        elif kind == "lpr":
            cam_live.last_plate = hit
        elif kind == "classification" and model:
            cam_live.classifications[model] = hit

    @callback
    def async_apply_live_ptz_preset(self, camera: str, preset: str) -> None:
        """Update last commanded PTZ preset for a camera."""
        self.live_state.ensure_camera(camera).active_ptz_preset = preset
