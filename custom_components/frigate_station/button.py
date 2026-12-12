"""Button platform for Frigate Station (full mode only)."""

from __future__ import annotations

from typing import Any

from homeassistant.components.button import ButtonDeviceClass, ButtonEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import MODE_FULL, PTZ_SERVICE_DIRECTION_TO_MQTT
from .entity import (
    FrigateCameraEntity,
    FrigateServerEntity,
    build_unique_id,
    get_entry_runtime,
)
from .services import async_execute_cleanup_old_exports, async_execute_ptz_command


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Frigate Station buttons in full mode."""
    runtime = get_entry_runtime(hass, entry)
    if runtime is None or runtime.operation_mode != MODE_FULL:
        return

    data = runtime.coordinator.data
    if data is None:
        return

    entities: list[ButtonEntity] = [
        FrigateRestartButton(runtime.coordinator, entry.entry_id, runtime),
        FrigateCleanupExportsButton(runtime.coordinator, entry.entry_id, runtime),
    ]

    for cam_name in sorted(data.config.cameras):
        meta = data.config.cameras[cam_name]
        entities.append(
            FrigateManualSnapshotButton(
                runtime.coordinator, entry.entry_id, runtime, cam_name
            )
        )
        if meta.ptz.pan_tilt:
            entities.append(
                FrigatePtzStopButton(
                    runtime.coordinator, entry.entry_id, runtime, cam_name
                )
            )

    async_add_entities(entities)


class FrigateRestartButton(FrigateServerEntity, ButtonEntity):
    """Button to restart the Frigate server."""

    _attr_device_class = ButtonDeviceClass.RESTART
    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: Any, entry_id: str, runtime: Any) -> None:
        super().__init__(coordinator, entry_id, runtime)
        self._attr_unique_id = build_unique_id(
            entry_id, "server", "button", "restart"
        )
        self._attr_name = "Restart Frigate"

    async def async_press(self) -> None:
        await self.runtime.client.async_restart()


class FrigateCleanupExportsButton(FrigateServerEntity, ButtonEntity):
    """Button triggering retention-based cleanup of expired Frigate exports."""

    _attr_entity_category = EntityCategory.CONFIG
    _attr_icon = "mdi:broom"

    def __init__(self, coordinator: Any, entry_id: str, runtime: Any) -> None:
        super().__init__(coordinator, entry_id, runtime)
        self._attr_unique_id = build_unique_id(
            entry_id, "server", "button", "cleanup_old_exports"
        )
        self._attr_name = "Cleanup Old Exports"

    async def async_press(self) -> None:
        await async_execute_cleanup_old_exports(self.runtime)


class FrigateManualSnapshotButton(FrigateCameraEntity, ButtonEntity):
    """Button creating a manual event snapshot for a camera."""

    _attr_icon = "mdi:camera-plus"

    def __init__(
        self, coordinator: Any, entry_id: str, runtime: Any, camera_name: str
    ) -> None:
        super().__init__(coordinator, entry_id, runtime, camera_name)
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "button", "manual_snapshot"
        )
        self._attr_name = "Create Manual Snapshot"

    async def async_press(self) -> None:
        await self.runtime.client.async_create_manual_event(
            self.camera_name, "manual", include_recording=False
        )


class FrigatePtzStopButton(FrigateCameraEntity, ButtonEntity):
    """Button sending an immediate PTZ STOP command."""

    _attr_icon = "mdi:stop-circle-outline"

    def __init__(
        self, coordinator: Any, entry_id: str, runtime: Any, camera_name: str
    ) -> None:
        super().__init__(coordinator, entry_id, runtime, camera_name)
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "button", "ptz_stop"
        )
        self._attr_name = "PTZ Stop"

    async def async_press(self) -> None:
        await async_execute_ptz_command(
            self.runtime,
            self.camera_name,
            PTZ_SERVICE_DIRECTION_TO_MQTT["stop"],
            rest_action="stop",
        )
