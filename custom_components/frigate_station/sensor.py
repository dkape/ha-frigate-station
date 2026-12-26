"""Sensor platform for Frigate Station (full mode only)."""

from __future__ import annotations

import math
from typing import Any, cast

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory, UnitOfInformation, UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import MODE_FULL
from .entity import (
    FrigateCameraEntity,
    FrigateServerEntity,
    build_unique_id,
    get_entry_runtime,
    slugify_mount,
)

_CAMERA_DIAGNOSTIC_SPECS: tuple[tuple[str, str, str], ...] = (
    ("camera_fps", "Camera FPS", "fps"),
    ("detection_fps", "Detection FPS", "fps"),
    ("process_fps", "Process FPS", "fps"),
    ("skipped_fps", "Skipped FPS", "fps"),
    ("reconnects_last_hour", "Reconnects Last Hour", "reconnects"),
)


def _dedupe_labels(labels: tuple[str, ...]) -> list[str]:
    return list(dict.fromkeys(("all", *labels)))


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Frigate Station sensors in full mode."""
    runtime = get_entry_runtime(hass, entry)
    if runtime is None or runtime.operation_mode != MODE_FULL:
        return

    data = runtime.coordinator.data
    if data is None:
        return

    entities: list[SensorEntity] = [
        FrigateServerSensor(runtime.coordinator, entry.entry_id, runtime, "status"),
        FrigateServerSensor(runtime.coordinator, entry.entry_id, runtime, "uptime"),
        FrigateServerSensor(
            runtime.coordinator, entry.entry_id, runtime, "detection_fps"
        ),
    ]

    for det_name in sorted(data.stats.detectors):
        entities.append(
            FrigateDetectorLatencySensor(
                runtime.coordinator, entry.entry_id, runtime, det_name
            )
        )

    for mount in sorted(data.stats.storage):
        for metric in ("free_pct", "used_pct", "free_mb"):
            entities.append(
                FrigateStorageSensor(
                    runtime.coordinator, entry.entry_id, runtime, mount, metric
                )
            )

    for cam_name in sorted(data.config.cameras):
        meta = data.config.cameras[cam_name]
        for label in _dedupe_labels(meta.objects_track):
            for kind in ("total", "active"):
                entities.append(
                    FrigateObjectCountSensor(
                        runtime.coordinator,
                        entry.entry_id,
                        runtime,
                        cam_name,
                        label,
                        kind,
                        tracked_labels=meta.objects_track,
                    )
                )

        for zone_name in meta.zones:
            zone_objs = meta.zone_objects.get(zone_name) or meta.objects_track
            for label in _dedupe_labels(zone_objs):
                entities.append(
                    FrigateZoneCountSensor(
                        runtime.coordinator,
                        entry.entry_id,
                        runtime,
                        cam_name,
                        zone_name,
                        label,
                        zone_labels=zone_objs,
                    )
                )

        if data.config.face_recognition_enabled:
            entities.append(
                FrigateFaceRecognitionSensor(
                    runtime.coordinator, entry.entry_id, runtime, cam_name
                )
            )
        if data.config.lpr_enabled:
            entities.append(
                FrigateLprSensor(
                    runtime.coordinator, entry.entry_id, runtime, cam_name
                )
            )

        for model_name in sorted(data.config.custom_classifications):
            model = data.config.custom_classifications[model_name]
            if not model.enabled:
                continue
            if model.objects and not any(
                obj in meta.objects_track for obj in model.objects
            ):
                continue
            entities.append(
                FrigateCustomClassificationSensor(
                    runtime.coordinator, entry.entry_id, runtime, cam_name, model_name
                )
            )

        if meta.audio_enabled:
            entities.append(
                FrigateAudioLevelSensor(
                    runtime.coordinator, entry.entry_id, runtime, cam_name, "audio_dbfs"
                )
            )
            entities.append(
                FrigateAudioLevelSensor(
                    runtime.coordinator, entry.entry_id, runtime, cam_name, "audio_rms"
                )
            )

        for metric, title, unit in _CAMERA_DIAGNOSTIC_SPECS:
            entities.append(
                FrigateCameraDiagnosticSensor(
                    runtime.coordinator,
                    entry.entry_id,
                    runtime,
                    cam_name,
                    metric,
                    title,
                    unit,
                )
            )

    async_add_entities(entities)


class FrigateObjectCountSensor(FrigateCameraEntity, SensorEntity):
    """Per-camera total or active object count sensor."""

    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_native_unit_of_measurement = "objects"

    def __init__(
        self,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        camera_name: str,
        label: str,
        kind: str,
        *,
        tracked_labels: tuple[str, ...] = (),
    ) -> None:
        listen_keys = (
            frozenset({"count:all", *(f"count:{lbl}" for lbl in tracked_labels)})
            if label == "all"
            else frozenset({f"count:{label}"})
        )
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=listen_keys,
        )
        self._label = label
        self._kind = kind
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "count", label, kind
        )
        self._attr_name = f"{label.replace('_', ' ').title()} {kind.title()} Count"

    @property
    def native_value(self) -> int:
        live = self._live_cam
        if live is None:
            return 0
        source = (
            live.active_object_counts
            if self._kind == "active"
            else live.object_counts
        )
        if self._label == "all":
            if "all" in source:
                return source["all"]
            return sum(v for k, v in source.items() if k != "all")
        return source.get(self._label, 0)


class FrigateZoneCountSensor(FrigateCameraEntity, SensorEntity):
    """Camera-scoped zone object count sensor."""

    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_native_unit_of_measurement = "objects"

    def __init__(
        self,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        camera_name: str,
        zone_name: str,
        label: str,
        *,
        zone_labels: tuple[str, ...] = (),
    ) -> None:
        listen_keys = (
            frozenset(
                {
                    f"zone:{zone_name}:all",
                    *(f"zone:{zone_name}:{lbl}" for lbl in zone_labels),
                }
            )
            if label == "all"
            else frozenset({f"zone:{zone_name}:{label}"})
        )
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=listen_keys,
        )
        self._zone_name = zone_name
        self._label = label
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "zone", zone_name, label, "count"
        )
        self._attr_name = (
            f"{zone_name.replace('_', ' ').title()} {label.replace('_', ' ').title()} Count"
        )

    @property
    def native_value(self) -> int:
        live = self._live_cam
        if live is None:
            return 0
        if self._label == "all":
            if (self._zone_name, "all") in live.zone_counts:
                return live.zone_counts[(self._zone_name, "all")]
            return sum(
                v
                for (z, lbl), v in live.zone_counts.items()
                if z == self._zone_name and lbl != "all"
            )
        return live.zone_counts.get((self._zone_name, self._label), 0)


class FrigateFaceRecognitionSensor(FrigateCameraEntity, SensorEntity):
    """Last recognized face sensor per camera."""

    _attr_icon = "mdi:face-recognition"

    def __init__(
        self, coordinator: Any, entry_id: str, runtime: Any, camera_name: str
    ) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=frozenset({"face"}),
        )
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "last_face"
        )
        self._attr_name = "Last Recognized Face"

    @property
    def native_value(self) -> str | None:
        live = self._live_cam
        return live.last_face.value if live and live.last_face else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        live = self._live_cam
        if not live or not live.last_face:
            return {}
        return {
            "score": live.last_face.score,
            "timestamp": live.last_face.timestamp,
            "event_id": live.last_face.event_id,
        }


class FrigateLprSensor(FrigateCameraEntity, SensorEntity):
    """Last recognized license plate sensor per camera."""

    _attr_icon = "mdi:car-info"

    def __init__(
        self, coordinator: Any, entry_id: str, runtime: Any, camera_name: str
    ) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=frozenset({"lpr"}),
        )
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "last_plate"
        )
        self._attr_name = "Last License Plate"

    @property
    def native_value(self) -> str | None:
        live = self._live_cam
        return live.last_plate.value if live and live.last_plate else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        live = self._live_cam
        if not live or not live.last_plate:
            return {}
        return {
            "score": live.last_plate.score,
            "timestamp": live.last_plate.timestamp,
            "event_id": live.last_plate.event_id,
        }


class FrigateCustomClassificationSensor(FrigateCameraEntity, SensorEntity):
    """Per-camera custom classification model sensor (e.g. 'Autos')."""

    _attr_icon = "mdi:tag-multiple"

    def __init__(
        self,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        camera_name: str,
        model_name: str,
    ) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=frozenset({f"classification:{model_name}"}),
        )
        self._model_name = model_name
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "classification", model_name
        )
        self._attr_name = f"Classification {model_name}"

    @property
    def native_value(self) -> str | None:
        live = self._live_cam
        if not live:
            return None
        hit = live.classifications.get(self._model_name)
        return hit.value if hit else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.coordinator.data
        model = (
            data.config.custom_classifications.get(self._model_name) if data else None
        )
        live = self._live_cam
        hit = live.classifications.get(self._model_name) if live else None
        attrs: dict[str, Any] = {"model": self._model_name}
        if model is not None:
            attrs["classification_type"] = model.classification_type
            attrs["threshold"] = model.threshold
            attrs["attributes"] = list(model.attributes)
        if hit is not None:
            attrs["score"] = hit.score
            attrs["timestamp"] = hit.timestamp
            attrs["event_id"] = hit.event_id
        return attrs


class FrigateAudioLevelSensor(FrigateCameraEntity, SensorEntity):
    """Per-camera live audio dBFS or RMS telemetry sensor."""

    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(
        self,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        camera_name: str,
        metric: str,
    ) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=frozenset({metric}),
        )
        self._metric = metric
        self._attr_unique_id = build_unique_id(entry_id, "cam", camera_name, metric)
        if metric == "audio_dbfs":
            self._attr_name = "Audio dBFS"
            self._attr_device_class = SensorDeviceClass.SOUND_PRESSURE
            self._attr_native_unit_of_measurement = "dB"
        else:
            self._attr_name = "Audio RMS"

    @property
    def native_value(self) -> float | None:
        live = self._live_cam
        if live is not None:
            val = live.audio_dbfs if self._metric == "audio_dbfs" else live.audio_rms
            if val is not None:
                return round(val, 2)
        data = self.coordinator.data
        if data is None:
            return None
        cam_stat = data.stats.cameras.get(self.camera_name, {})
        raw_key = "audio_dBFS" if self._metric == "audio_dbfs" else "audio_rms"
        raw = cam_stat.get(raw_key)
        if raw is None:
            return None
        try:
            fval = float(raw)
        except (TypeError, ValueError):
            return None
        return round(fval, 2) if math.isfinite(fval) else None


class FrigateCameraDiagnosticSensor(FrigateCameraEntity, SensorEntity):
    """Per-camera FPS and reconnect diagnostic sensor."""

    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(
        self,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        camera_name: str,
        metric: str,
        title: str,
        unit: str,
    ) -> None:
        super().__init__(coordinator, entry_id, runtime, camera_name)
        self._metric = metric
        self._attr_unique_id = build_unique_id(entry_id, "cam", camera_name, metric)
        self._attr_name = title
        self._attr_native_unit_of_measurement = unit

    @property
    def native_value(self) -> float | int | None:
        data = self.coordinator.data
        if data is None:
            return None
        cam_stat = data.stats.cameras.get(self.camera_name, {})
        raw = cam_stat.get(self._metric)
        if raw is None:
            return None
        try:
            val = float(raw)
        except (TypeError, ValueError):
            return None
        if not math.isfinite(val):
            return None
        if self._metric == "reconnects_last_hour":
            return int(val)
        return round(val, 2)


class FrigateDetectorLatencySensor(FrigateServerEntity, SensorEntity):
    """Per-detector inference latency sensor (e.g. Coral TPU in ms)."""

    _attr_device_class = SensorDeviceClass.DURATION
    _attr_native_unit_of_measurement = UnitOfTime.MILLISECONDS
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(
        self, coordinator: Any, entry_id: str, runtime: Any, detector: str
    ) -> None:
        super().__init__(coordinator, entry_id, runtime)
        self._detector = detector
        self._attr_unique_id = build_unique_id(
            entry_id, "server", "detector", detector, "inference_speed"
        )
        self._attr_name = f"Detector {detector} Inference Speed"

    @property
    def native_value(self) -> float | None:
        data = self.coordinator.data
        if data is None:
            return None
        det = data.stats.detectors.get(self._detector, {})
        raw = det.get("inference_speed")
        if raw is None:
            return None
        try:
            val = float(raw)
        except (TypeError, ValueError):
            return None
        return round(val, 2) if math.isfinite(val) else None


class FrigateStorageSensor(FrigateServerEntity, SensorEntity):
    """Per-mount storage telemetry sensor (e.g. Frigate recordings/clips)."""

    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(
        self,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        mount: str,
        metric: str,
    ) -> None:
        super().__init__(coordinator, entry_id, runtime)
        self._mount = mount
        self._metric = metric
        mount_slug = slugify_mount(mount)
        self._attr_unique_id = build_unique_id(
            entry_id, "server", "storage", mount_slug, metric
        )
        label_map = {
            "free_pct": f"Storage {mount} Free",
            "used_pct": f"Storage {mount} Used",
            "free_mb": f"Storage {mount} Free MB",
        }
        self._attr_name = label_map[metric]
        if metric in {"free_pct", "used_pct"}:
            self._attr_native_unit_of_measurement = "%"
        else:
            self._attr_device_class = SensorDeviceClass.DATA_SIZE
            self._attr_native_unit_of_measurement = UnitOfInformation.MEGABYTES

    @property
    def native_value(self) -> float | None:
        data = self.coordinator.data
        if data is None:
            return None
        stat = data.stats.storage.get(self._mount)
        if not isinstance(stat, dict):
            return None
        try:
            total = float(stat.get("total") or 0.0)
            free = (
                float(stat["free"])
                if stat.get("free") is not None
                else total - float(stat.get("used") or 0.0)
            )
        except (TypeError, ValueError):
            return None
        if not math.isfinite(total) or not math.isfinite(free) or total <= 0:
            return None
        free = max(0.0, free)
        if self._metric == "free_mb":
            return round(free, 1)
        free_pct = max(0.0, min(100.0, (free / total) * 100.0))
        if self._metric == "free_pct":
            return round(free_pct, 1)
        return round(100.0 - free_pct, 1)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.coordinator.data
        stat = data.stats.storage.get(self._mount, {}) if data else {}
        return {
            "mount": self._mount,
            "mount_type": stat.get("mount_type"),
            "total_mb": stat.get("total"),
            "used_mb": stat.get("used"),
        }


class FrigateServerSensor(FrigateServerEntity, SensorEntity):
    """Global Frigate server status, uptime, and total detection FPS sensors."""

    def __init__(
        self, coordinator: Any, entry_id: str, runtime: Any, key: str
    ) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            listen_keys=frozenset({"availability"}) if key == "status" else frozenset(),
        )
        self._key = key
        self._attr_unique_id = build_unique_id(entry_id, "server", key)
        if key == "status":
            self._attr_name = "Status"
        elif key == "uptime":
            self._attr_name = "Uptime"
            self._attr_device_class = SensorDeviceClass.DURATION
            self._attr_native_unit_of_measurement = UnitOfTime.SECONDS
            self._attr_state_class = SensorStateClass.TOTAL_INCREASING
            self._attr_entity_category = EntityCategory.DIAGNOSTIC
        else:
            self._attr_name = "Detection FPS"
            self._attr_native_unit_of_measurement = "fps"
            self._attr_state_class = SensorStateClass.MEASUREMENT
            self._attr_entity_category = EntityCategory.DIAGNOSTIC

    @property
    def available(self) -> bool:
        if self._key == "status":
            return bool(self.coordinator.last_update_success)
        return super().available

    @property
    def native_value(self) -> str | float | None:
        if self._key == "status":
            return (
                "offline"
                if self.coordinator.live_state.frigate_online is False
                else "online"
            )
        data = self.coordinator.data
        if data is None:
            return None
        if self._key == "uptime":
            return cast(float, round(data.stats.service_uptime, 1))
        total_fps = sum(cam.detection_fps for cam in data.config.cameras.values())
        return cast(float, round(total_fps, 2))
