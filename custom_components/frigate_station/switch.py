"""Switch platform for Frigate Station (full mode only)."""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import MODE_FULL
from .entity import (
    FrigateBirdseyeEntity,
    FrigateCameraEntity,
    build_unique_id,
    get_entry_runtime,
)

_CAMERA_SWITCH_SPECS: tuple[tuple[str, str, str, EntityCategory | None], ...] = (
    ("enabled", "Enabled", "enabled", EntityCategory.CONFIG),
    ("detect", "Detect", "detect_enabled", None),
    ("recordings", "Recordings", "record_enabled", None),
    ("snapshots", "Snapshots", "snapshots_enabled", None),
    ("audio", "Audio", "audio_enabled", None),
    ("motion", "Motion Detection", "motion_enabled", None),
    ("review_alerts", "Review Alerts", "review_alerts_enabled", None),
    ("review_detections", "Review Detections", "review_detections_enabled", None),
    ("improve_contrast", "Improve Contrast", "improve_contrast", EntityCategory.CONFIG),
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Frigate Station switches in full mode."""
    runtime = get_entry_runtime(hass, entry)
    if runtime is None or runtime.operation_mode != MODE_FULL:
        return

    data = runtime.coordinator.data
    if data is None:
        return

    entities: list[SwitchEntity] = [
        FrigateBirdseyeSwitch(runtime.coordinator, entry.entry_id, runtime)
    ]

    for cam_name in sorted(data.config.cameras):
        meta = data.config.cameras[cam_name]
        for feature, title, meta_attr, category in _CAMERA_SWITCH_SPECS:
            entities.append(
                FrigateCameraSwitch(
                    runtime.coordinator,
                    entry.entry_id,
                    runtime,
                    cam_name,
                    feature,
                    title,
                    meta_attr,
                    category,
                )
            )
        if meta.ptz.pan_tilt:
            entities.append(
                FrigateCameraSwitch(
                    runtime.coordinator,
                    entry.entry_id,
                    runtime,
                    cam_name,
                    "ptz_autotracker",
                    "PTZ Autotracker",
                    "ptz_autotracker_enabled",
                    EntityCategory.CONFIG,
                )
            )

    async_add_entities(entities)


class FrigateCameraSwitch(FrigateCameraEntity, SwitchEntity):
    """Per-camera feature toggle switch backed by PUT /api/camera/{cam}/set/{feature}."""

    def __init__(
        self,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        camera_name: str,
        feature: str,
        title: str,
        meta_attr: str,
        category: EntityCategory | None,
    ) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=frozenset({feature}),
        )
        self._feature = feature
        self._meta_attr = meta_attr
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "switch", feature
        )
        self._attr_name = title
        if category is not None:
            self._attr_entity_category = category

    @property
    def available(self) -> bool:
        """Keep the 'enabled' switch available even when the camera is turned off."""
        if self._feature == "enabled":
            return bool(
                super(FrigateCameraEntity, self).available
                and self._camera_meta is not None
            )
        return super().available

    @property
    def is_on(self) -> bool:
        meta = self._camera_meta
        return bool(meta and getattr(meta, self._meta_attr, False))

    async def _async_set_state(self, enabled: bool) -> None:
        await self.runtime.client.async_set_camera_feature(
            self.camera_name, self._feature, "ON" if enabled else "OFF"
        )
        self.coordinator.async_apply_mqtt_camera_state(
            self.camera_name, self._feature, enabled
        )
        self.async_write_ha_state()

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self._async_set_state(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self._async_set_state(False)


class FrigateBirdseyeSwitch(FrigateBirdseyeEntity, SwitchEntity):
    """Global Birdseye enabled switch."""

    def __init__(self, coordinator: Any, entry_id: str, runtime: Any) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            listen_keys=frozenset({"birdseye"}),
        )
        self._attr_unique_id = build_unique_id(
            entry_id, "birdseye", "switch", "enabled"
        )
        self._attr_name = "Birdseye"

    @property
    def is_on(self) -> bool:
        data = self.coordinator.data
        return bool(data and data.config.birdseye.enabled)

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.runtime.client.async_set_camera_feature("*", "birdseye", "ON")
        self.coordinator.async_apply_mqtt_camera_state("*", "birdseye", True)
        self.async_write_ha_state()

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.runtime.client.async_set_camera_feature("*", "birdseye", "OFF")
        self.coordinator.async_apply_mqtt_camera_state("*", "birdseye", False)
        self.async_write_ha_state()
