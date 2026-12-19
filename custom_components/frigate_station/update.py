"""Update platform for Frigate Station (full mode only, read-only)."""

from __future__ import annotations

from typing import Any

from homeassistant.components.update import UpdateEntity, UpdateEntityFeature
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import MODE_FULL, RELEASE_URL_BASE, SAFE_SEMVER_TAG_RE
from .entity import FrigateServerEntity, build_unique_id, get_entry_runtime
from .models import normalize_frigate_version


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Frigate Station update entity in full mode."""
    runtime = get_entry_runtime(hass, entry)
    if runtime is None or runtime.operation_mode != MODE_FULL:
        return

    if runtime.coordinator.data is None:
        return

    async_add_entities(
        [FrigateServerUpdateEntity(runtime.coordinator, entry.entry_id, runtime)]
    )


class FrigateServerUpdateEntity(FrigateServerEntity, UpdateEntity):
    """Read-only Frigate server version & release status entity."""

    _attr_supported_features = UpdateEntityFeature(0)

    def __init__(self, coordinator: Any, entry_id: str, runtime: Any) -> None:
        super().__init__(coordinator, entry_id, runtime)
        self._attr_unique_id = build_unique_id(entry_id, "server", "update")
        self._attr_name = "Frigate Server"

    @property
    def installed_version(self) -> str | None:
        data = self.coordinator.data
        if data is None:
            return None
        return normalize_frigate_version(
            data.stats.raw_service_version or data.config.version
        )

    @property
    def latest_version(self) -> str | None:
        data = self.coordinator.data
        if data is None:
            return None
        return (
            normalize_frigate_version(data.stats.latest_service_version)
            or self.installed_version
        )

    @property
    def release_url(self) -> str | None:
        latest = self.latest_version
        if not latest or not SAFE_SEMVER_TAG_RE.fullmatch(latest):
            return None
        return f"{RELEASE_URL_BASE}{latest}"
