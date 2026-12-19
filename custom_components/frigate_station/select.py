"""Select platform for Frigate Station (full mode only)."""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.components.select import SelectEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .api import FrigateApiError, FrigateValidationError, validate_ptz_preset
from .const import MODE_FULL
from .entity import (
    FrigateBirdseyeEntity,
    FrigateCameraEntity,
    build_unique_id,
    get_entry_runtime,
)
from .services import async_execute_ptz_command

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Frigate Station select entities in full mode."""
    runtime = get_entry_runtime(hass, entry)
    if runtime is None or runtime.operation_mode != MODE_FULL:
        return

    data = runtime.coordinator.data
    if data is None:
        return

    entities: list[SelectEntity] = [
        FrigateBirdseyeModeSelect(runtime.coordinator, entry.entry_id, runtime)
    ]

    for cam_name in sorted(data.config.cameras):
        meta = data.config.cameras[cam_name]
        if not meta.ptz.pan_tilt:
            continue
        presets: list[str] = list(meta.ptz.presets)
        try:
            ptz_info = await runtime.client.async_get_ptz_info(cam_name)
            raw_presets = ptz_info.get("presets")
            if isinstance(raw_presets, list):
                presets = [
                    str(p).strip()
                    for p in raw_presets
                    if isinstance(p, str) and p.strip()
                ]
        except FrigateApiError as err:
            _LOGGER.debug(
                "PTZ info unavailable for %s during select setup: %s", cam_name, err
            )
            presets = []

        entities.append(
            FrigatePtzPresetSelect(
                runtime.coordinator,
                entry.entry_id,
                runtime,
                cam_name,
                presets,
            )
        )

    async_add_entities(entities)


class FrigatePtzPresetSelect(FrigateCameraEntity, SelectEntity):
    """Per-PTZ-camera preset selector with offline/empty-preset resilience."""

    def __init__(
        self,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        camera_name: str,
        presets: list[str],
    ) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=frozenset({"ptz_preset"}),
        )
        self._presets = list(dict.fromkeys(presets))
        self._attr_options = self._presets
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "select", "ptz_preset"
        )
        self._attr_name = "PTZ Preset"

    @property
    def available(self) -> bool:
        return bool(super().available and len(self._presets) > 0)

    @property
    def current_option(self) -> str | None:
        live = self._live_cam
        if live and live.active_ptz_preset in self._presets:
            return live.active_ptz_preset
        return None

    async def async_select_option(self, option: str) -> None:
        if option not in self._presets:
            raise ServiceValidationError(
                f"Preset {option!r} is not configured for camera {self.camera_name!r}."
            )
        try:
            clean_preset = validate_ptz_preset(option)
        except FrigateValidationError as err:
            raise ServiceValidationError(str(err)) from err

        await async_execute_ptz_command(
            self.runtime,
            self.camera_name,
            f"preset_{clean_preset}",
            rest_action="preset",
            rest_preset=clean_preset,
        )
        self.coordinator.async_apply_live_ptz_preset(self.camera_name, clean_preset)
        self.async_write_ha_state()


class FrigateBirdseyeModeSelect(FrigateBirdseyeEntity, SelectEntity):
    """Global Birdseye operating mode selector."""

    _attr_entity_category = EntityCategory.CONFIG
    _attr_options = ["continuous", "motion", "objects"]

    def __init__(self, coordinator: Any, entry_id: str, runtime: Any) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            listen_keys=frozenset({"birdseye_mode"}),
        )
        self._attr_unique_id = build_unique_id(
            entry_id, "birdseye", "select", "mode"
        )
        self._attr_name = "Birdseye Mode"

    @property
    def current_option(self) -> str | None:
        data = self.coordinator.data
        if data is None:
            return None
        mode = data.config.birdseye.mode.lower()
        return mode if mode in self._attr_options else "objects"

    async def async_select_option(self, option: str) -> None:
        cleaned = option.strip().lower()
        if cleaned not in self._attr_options:
            raise ServiceValidationError(f"Unsupported birdseye mode: {option!r}")
        await self.runtime.client.async_set_camera_feature(
            "*", "birdseye_mode", cleaned.upper()
        )
        self.coordinator.async_apply_mqtt_camera_state(
            "*", "birdseye_mode", cleaned
        )
        self.async_write_ha_state()
