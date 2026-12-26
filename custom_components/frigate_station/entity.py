"""Shared base entities and DeviceInfo helpers for Frigate Station."""

from __future__ import annotations

import re
from typing import Any, cast

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN, SIGNAL_FRIGATE_ENTITY_UPDATE
from .coordinator import FrigateStationCoordinator
from .models import CameraLiveState, CameraMetadata


def build_unique_id(entry_id: str, scope: str, *parts: str) -> str:
    """Build a collision-free unique_id scoped by config entry and domain hierarchy."""
    segments = [str(entry_id), str(scope)]
    for part in parts:
        cleaned = str(part)
        if cleaned:
            segments.append(cleaned)
    return ":".join(segments)


def slugify_mount(mount: str) -> str:
    """Convert a filesystem mount path into a safe unique_id slug."""
    cleaned = re.sub(r"[^A-Za-z0-9]+", "_", mount.strip("/"))
    cleaned = cleaned.strip("_").lower()
    return cleaned or "root"


def get_entry_runtime(hass: HomeAssistant, entry: ConfigEntry) -> Any:
    """Resolve the FrigateStationRuntime for a config entry without importing __init__."""
    runtime = hass.data.get(DOMAIN, {}).get(entry.entry_id)
    if runtime is not None:
        return runtime
    return getattr(entry, "runtime_data", None)


def server_device_info(
    entry_id: str,
    coordinator: FrigateStationCoordinator,
) -> DeviceInfo:
    """Return DeviceInfo for the Frigate Station Server device."""
    version = coordinator.data.config.version if coordinator.data else None
    return DeviceInfo(
        identifiers={(DOMAIN, f"{entry_id}:server")},
        name="Frigate Station Server",
        manufacturer="Frigate",
        model="Frigate NVR",
        sw_version=version if version and version != "unknown" else None,
        configuration_url=coordinator.client.base_url,
    )


def camera_device_info(
    entry_id: str,
    camera_name: str,
    coordinator: FrigateStationCoordinator,
) -> DeviceInfo:
    """Return DeviceInfo for a single Frigate camera device."""
    return DeviceInfo(
        identifiers={(DOMAIN, f"{entry_id}:camera:{camera_name}")},
        name=camera_name,
        manufacturer="Frigate",
        model="Frigate Camera",
        via_device=(DOMAIN, f"{entry_id}:server"),
        configuration_url=coordinator.client.base_url,
    )


def birdseye_device_info(entry_id: str) -> DeviceInfo:
    """Return DeviceInfo for the Frigate Birdseye virtual device."""
    return DeviceInfo(
        identifiers={(DOMAIN, f"{entry_id}:birdseye")},
        name="Birdseye",
        manufacturer="Frigate",
        model="Frigate Birdseye",
        via_device=(DOMAIN, f"{entry_id}:server"),
    )


class FrigateStationEntity(CoordinatorEntity[FrigateStationCoordinator]):
    """Base entity combining CoordinatorEntity with granular MQTT dispatcher updates."""

    _attr_has_entity_name = True

    def __init__(
        self,
        coordinator: FrigateStationCoordinator,
        entry_id: str,
        runtime: Any,
        *,
        scope: str,
        camera: str = "*",
        listen_keys: frozenset[str] = frozenset(),
    ) -> None:
        super().__init__(coordinator)
        self.entry_id = entry_id
        self.runtime = runtime
        self._entity_scope = scope
        self._entity_camera = camera
        self._listen_keys = listen_keys

    @property
    def available(self) -> bool:
        """Return True if coordinator succeeded and Frigate MQTT availability is not offline."""
        return bool(
            super().available and self.coordinator.live_state.frigate_online is not False
        )

    async def async_added_to_hass(self) -> None:
        """Subscribe to granular entity update dispatcher signals."""
        await super().async_added_to_hass()

        @callback
        def _handle_entity_update(
            entry_id: str, scope: str, camera: str, key: str
        ) -> None:
            if entry_id != self.entry_id:
                return
            if scope == "server" and key == "availability":
                self.async_write_ha_state()
                return
            if not self._listen_keys:
                return
            if (
                scope == self._entity_scope
                and camera in {self._entity_camera, "*"}
                and (key in self._listen_keys or "*" in self._listen_keys or key == "*")
            ):
                self.async_write_ha_state()

        self.async_on_remove(
            async_dispatcher_connect(
                self.hass,
                SIGNAL_FRIGATE_ENTITY_UPDATE,
                _handle_entity_update,
            )
        )


class FrigateServerEntity(FrigateStationEntity):
    """Base entity attached to the Frigate Station Server device."""

    def __init__(
        self,
        coordinator: FrigateStationCoordinator,
        entry_id: str,
        runtime: Any,
        *,
        listen_keys: frozenset[str] = frozenset(),
    ) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            scope="server",
            camera="*",
            listen_keys=listen_keys,
        )
        self._attr_device_info = server_device_info(entry_id, coordinator)


class FrigateCameraEntity(FrigateStationEntity):
    """Base entity attached to a specific Frigate camera device."""

    def __init__(
        self,
        coordinator: FrigateStationCoordinator,
        entry_id: str,
        runtime: Any,
        camera_name: str,
        *,
        listen_keys: frozenset[str] = frozenset(),
    ) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            scope="camera",
            camera=camera_name,
            listen_keys=listen_keys,
        )
        self.camera_name = camera_name
        self._attr_device_info = camera_device_info(entry_id, camera_name, coordinator)

    @property
    def _camera_meta(self) -> CameraMetadata | None:
        if self.coordinator.data is None:
            return None
        return cast(CameraMetadata | None, self.coordinator.data.config.cameras.get(self.camera_name))

    @property
    def _live_cam(self) -> CameraLiveState | None:
        return cast(CameraLiveState | None, self.coordinator.live_state.cameras.get(self.camera_name))

    @property
    def available(self) -> bool:
        """Return True if camera is configured, enabled, and integration is online."""
        meta = self._camera_meta
        return bool(super().available and meta is not None and meta.enabled)


class FrigateBirdseyeEntity(FrigateStationEntity):
    """Base entity attached to the Frigate Birdseye virtual device."""

    def __init__(
        self,
        coordinator: FrigateStationCoordinator,
        entry_id: str,
        runtime: Any,
        *,
        listen_keys: frozenset[str] = frozenset(),
    ) -> None:
        super().__init__(
            coordinator,
            entry_id,
            runtime,
            scope="birdseye",
            camera="*",
            listen_keys=listen_keys,
        )
        self._attr_device_info = birdseye_device_info(entry_id)
