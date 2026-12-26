"""Binary sensor platform for Frigate Station (full mode only)."""

from __future__ import annotations

from typing import Any, cast

from homeassistant.components.binary_sensor import (
    BinarySensorDeviceClass,
    BinarySensorEntity,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import MODE_FULL
from .entity import (
    FrigateCameraEntity,
    FrigateServerEntity,
    build_unique_id,
    get_entry_runtime,
)


def _dedupe_labels(labels: tuple[str, ...]) -> list[str]:
    return list(dict.fromkeys(("all", *labels)))


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Frigate Station binary sensors in full mode."""
    runtime = get_entry_runtime(hass, entry)
    if runtime is None or runtime.operation_mode != MODE_FULL:
        return

    data = runtime.coordinator.data
    if data is None:
        return

    entities: list[BinarySensorEntity] = [
        FrigateDiskProtectionBinarySensor(runtime.coordinator, entry.entry_id, runtime)
    ]

    for cam_name in sorted(data.config.cameras):
        meta = data.config.cameras[cam_name]
        entities.append(
            FrigateMotionBinarySensor(
                runtime.coordinator, entry.entry_id, runtime, cam_name
            )
        )
        for label in _dedupe_labels(meta.objects_track):
            entities.append(
                FrigateCameraOccupancyBinarySensor(
                    runtime.coordinator,
                    entry.entry_id,
                    runtime,
                    cam_name,
                    label,
                    tracked_labels=meta.objects_track,
                )
            )
        for zone_name in meta.zones:
            zone_objs = meta.zone_objects.get(zone_name) or meta.objects_track
            for label in _dedupe_labels(zone_objs):
                entities.append(
                    FrigateZoneOccupancyBinarySensor(
                        runtime.coordinator,
                        entry.entry_id,
                        runtime,
                        cam_name,
                        zone_name,
                        label,
                        zone_labels=zone_objs,
                    )
                )
        for sound in meta.audio_listen:
            entities.append(
                FrigateAudioBinarySensor(
                    runtime.coordinator, entry.entry_id, runtime, cam_name, sound
                )
            )

    async_add_entities(entities)


class FrigateMotionBinarySensor(FrigateCameraEntity, BinarySensorEntity):
    """Per-camera live motion detection binary sensor."""

    _attr_device_class = BinarySensorDeviceClass.MOTION

    def __init__(
        self, coordinator: Any, entry_id: str, runtime: Any, camera_name: str
    ) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=frozenset({"motion"}),
        )
        self._attr_unique_id = build_unique_id(entry_id, "cam", camera_name, "motion")
        self._attr_name = "Motion"

    @property
    def is_on(self) -> bool:
        live = self._live_cam
        return bool(live and live.motion_active)


class FrigateCameraOccupancyBinarySensor(FrigateCameraEntity, BinarySensorEntity):
    """Per-camera active object occupancy binary sensor."""

    _attr_device_class = BinarySensorDeviceClass.OCCUPANCY

    def __init__(
        self,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        camera_name: str,
        label: str,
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
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "occupancy", label
        )
        self._attr_name = f"{label.replace('_', ' ').title()} Occupancy"

    @property
    def is_on(self) -> bool:
        live = self._live_cam
        if live is None:
            return False
        if self._label == "all":
            if "all" in live.active_object_counts:
                return live.active_object_counts["all"] > 0
            return any(count > 0 for count in live.active_object_counts.values())
        return live.active_object_counts.get(self._label, 0) > 0


class FrigateZoneOccupancyBinarySensor(FrigateCameraEntity, BinarySensorEntity):
    """Camera-scoped zone occupancy binary sensor (prevents cross-camera collisions)."""

    _attr_device_class = BinarySensorDeviceClass.OCCUPANCY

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
            entry_id, "cam", camera_name, "zone", zone_name, label, "occupancy"
        )
        self._attr_name = (
            f"{zone_name.replace('_', ' ').title()} {label.replace('_', ' ').title()} Occupancy"
        )

    @property
    def is_on(self) -> bool:
        live = self._live_cam
        if live is None:
            return False
        if self._label == "all":
            if (self._zone_name, "all") in live.zone_active_counts:
                return live.zone_active_counts[(self._zone_name, "all")] > 0
            return any(
                count > 0
                for (z, _lbl), count in live.zone_active_counts.items()
                if z == self._zone_name
            )
        return live.zone_active_counts.get((self._zone_name, self._label), 0) > 0


class FrigateAudioBinarySensor(FrigateCameraEntity, BinarySensorEntity):
    """Per-camera audio sound classification binary sensor."""

    _attr_device_class = BinarySensorDeviceClass.SOUND

    def __init__(
        self,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        camera_name: str,
        sound: str,
    ) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=frozenset({f"audio:{sound}"}),
        )
        self._sound = sound
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "audio", sound
        )
        self._attr_name = f"Audio {sound.replace('_', ' ').title()}"

    @property
    def is_on(self) -> bool:
        live = self._live_cam
        return bool(live and live.audio_detections.get(self._sound, False))


class FrigateDiskProtectionBinarySensor(FrigateServerEntity, BinarySensorEntity):
    """Server-level diagnostic problem sensor for 5% fail-closed disk protection."""

    _attr_device_class = BinarySensorDeviceClass.PROBLEM
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, coordinator: Any, entry_id: str, runtime: Any) -> None:
        super().__init__(coordinator, entry_id, runtime)
        self._attr_unique_id = build_unique_id(
            entry_id, "server", "disk_protection"
        )
        self._attr_name = "Export Disk Protection"

    def _policy(self) -> dict[str, Any]:
        data = self.coordinator.data
        if data is None:
            return {"exports_blocked": True, "blocked_reason": "no_data"}
        return cast(
            dict[str, Any],
            data.stats.evaluate_disk_policy(
                self.runtime.min_free_disk_percent,
                self.runtime.export_retention_days,
                fail_closed=True,
            ),
        )

    @property
    def is_on(self) -> bool:
        return bool(self._policy().get("exports_blocked", True))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return self._policy()
