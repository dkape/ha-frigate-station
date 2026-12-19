"""Number platform for Frigate Station (full mode only)."""

from __future__ import annotations

from typing import Any

from homeassistant.components.number import NumberEntity, NumberMode
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import MODE_FULL, NUMERIC_CAMERA_FEATURES
from .entity import FrigateCameraEntity, build_unique_id, get_entry_runtime


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Frigate Station number entities in full mode."""
    runtime = get_entry_runtime(hass, entry)
    if runtime is None or runtime.operation_mode != MODE_FULL:
        return

    data = runtime.coordinator.data
    if data is None:
        return

    entities: list[NumberEntity] = []
    for cam_name in sorted(data.config.cameras):
        entities.append(
            FrigateCameraNumber(
                runtime.coordinator,
                entry.entry_id,
                runtime,
                cam_name,
                "motion_threshold",
                "Motion Threshold",
            )
        )
        entities.append(
            FrigateCameraNumber(
                runtime.coordinator,
                entry.entry_id,
                runtime,
                cam_name,
                "motion_contour_area",
                "Motion Contour Area",
            )
        )

    async_add_entities(entities)


class FrigateCameraNumber(FrigateCameraEntity, NumberEntity):
    """Per-camera motion tuning number entity."""

    _attr_entity_category = EntityCategory.CONFIG
    _attr_mode = NumberMode.BOX
    _attr_native_step = 1.0

    def __init__(
        self,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        camera_name: str,
        feature: str,
        title: str,
    ) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=frozenset({feature}),
        )
        self._feature = feature
        min_val, max_val = NUMERIC_CAMERA_FEATURES[feature]
        self._attr_native_min_value = float(min_val)
        self._attr_native_max_value = float(max_val)
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "number", feature
        )
        self._attr_name = title

    @property
    def native_value(self) -> float | None:
        live = self._live_cam
        if live is not None:
            live_val = getattr(live, self._feature, None)
            if live_val is not None:
                return float(live_val)
        meta = self._camera_meta
        if meta is None:
            return None
        return float(getattr(meta, self._feature))

    async def async_set_native_value(self, value: float) -> None:
        int_val = int(round(value))
        await self.runtime.client.async_set_camera_feature(
            self.camera_name, self._feature, int_val
        )
        self.coordinator.async_apply_mqtt_camera_state(
            self.camera_name, self._feature, int_val
        )
        self.async_write_ha_state()
