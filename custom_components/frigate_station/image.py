"""Image platform for Frigate Station (full mode only)."""

from __future__ import annotations

import logging
from datetime import UTC, datetime
from typing import Any, cast

from homeassistant.components.image import ImageEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .api import FrigateApiError
from .const import MODE_FULL
from .entity import FrigateCameraEntity, build_unique_id, get_entry_runtime

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Frigate Station image entities in full mode."""
    runtime = get_entry_runtime(hass, entry)
    if runtime is None or runtime.operation_mode != MODE_FULL:
        return

    data = runtime.coordinator.data
    if data is None:
        return

    entities: list[ImageEntity] = []
    for cam_name in sorted(data.config.cameras):
        meta = data.config.cameras[cam_name]
        entities.append(
            FrigateLatestImage(
                hass, runtime.coordinator, entry.entry_id, runtime, cam_name
            )
        )
        for label in dict.fromkeys(meta.objects_track):
            entities.append(
                FrigateBestObjectImage(
                    hass,
                    runtime.coordinator,
                    entry.entry_id,
                    runtime,
                    cam_name,
                    label,
                )
            )

    async_add_entities(entities)


class FrigateLatestImage(FrigateCameraEntity, ImageEntity):
    """Per-camera latest snapshot image entity."""

    _attr_content_type = "image/jpeg"

    def __init__(
        self,
        hass: HomeAssistant,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        camera_name: str,
    ) -> None:
        meta = (
            coordinator.data.config.cameras.get(camera_name)
            if coordinator.data
            else None
        )
        listen = {"motion"} | (
            {f"image:{lbl}" for lbl in meta.objects_track} if meta else set()
        )
        FrigateCameraEntity.__init__(
            self,
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=frozenset(listen),
        )
        ImageEntity.__init__(self, hass)
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "image", "latest"
        )
        self._attr_name = "Latest Snapshot"
        self._initial_updated = datetime.now(UTC)

    @property
    def image_last_updated(self) -> datetime | None:
        live = self._live_cam
        if live is not None:
            latest_event_ts = (
                max(live.last_event_thumbnail_at.values())
                if live.last_event_thumbnail_at
                else 0.0
            )
            latest_ts = max(latest_event_ts, live.last_motion_at)
            if latest_ts > 0:
                return datetime.fromtimestamp(latest_ts, tz=UTC)
        return self._initial_updated

    async def async_image(self) -> bytes | None:
        if not self.available:
            return None
        try:
            body, _ct = await self.runtime.client.async_fetch_media(
                f"/api/{self.camera_name}/latest.jpg"
            )
            return cast(bytes, body)
        except FrigateApiError as err:
            _LOGGER.debug(
                "Latest image fetch failed for %s: %s", self.camera_name, err
            )
            return None


class FrigateBestObjectImage(FrigateCameraEntity, ImageEntity):
    """Per-camera best-object thumbnail image entity."""

    _attr_content_type = "image/jpeg"

    def __init__(
        self,
        hass: HomeAssistant,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        camera_name: str,
        label: str,
    ) -> None:
        FrigateCameraEntity.__init__(
            self,
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=frozenset({f"image:{label}"}),
        )
        ImageEntity.__init__(self, hass)
        self._label = label
        self._attr_unique_id = build_unique_id(
            entry_id, "cam", camera_name, "image", "best", label
        )
        self._attr_name = f"Best {label.replace('_', ' ').title()}"

    @property
    def image_last_updated(self) -> datetime | None:
        live = self._live_cam
        if live:
            ts = live.last_event_thumbnail_at.get(self._label)
            if ts and ts > 0:
                return datetime.fromtimestamp(ts, tz=UTC)
        return None

    async def async_image(self) -> bytes | None:
        if not self.available:
            return None
        try:
            body, _ct = await self.runtime.client.async_fetch_media(
                f"/api/{self.camera_name}/{self._label}/best.jpg"
            )
            return cast(bytes, body)
        except FrigateApiError as err:
            _LOGGER.debug(
                "Best %s image unavailable for %s: %s",
                self._label,
                self.camera_name,
                err,
            )
            return None
