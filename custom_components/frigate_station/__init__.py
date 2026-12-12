"""Frigate Station Home Assistant integration setup."""

from __future__ import annotations

import logging
from dataclasses import dataclass

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.storage import Store

from .api import FrigateApiClient
from .const import (
    CONF_AUTO_CLEANUP_EXPORTS,
    CONF_BASE_URL,
    CONF_EXPORT_RETENTION_DAYS,
    CONF_MEDIA_TOKEN_TTL,
    CONF_MIN_FREE_DISK_PERCENT,
    CONF_MQTT_PREFIX,
    CONF_OPERATION_MODE,
    CONF_TOKEN,
    CONF_VERIFY_SSL,
    DEFAULT_AUTO_CLEANUP_EXPORTS,
    DEFAULT_EXPORT_RETENTION_DAYS,
    DEFAULT_MEDIA_TOKEN_TTL,
    DEFAULT_MIN_FREE_DISK_PERCENT,
    DEFAULT_MQTT_PREFIX,
    DEFAULT_OPERATION_MODE,
    DEFAULT_VERIFY_SSL,
    DOMAIN,
    FULL_PLATFORMS,
    MAX_MEDIA_TOKEN_TTL,
    MODE_FULL,
    STORAGE_KEY_SIGNING,
    STORAGE_VERSION,
    normalize_operation_mode,
)
from .coordinator import FrigateStationCoordinator
from .models import clamp_disk_policy
from .mqtt_bridge import FrigateEventDispatcher, FrigateMqttBridge
from .panel import async_register_panel, async_unregister_panel
from .services import async_register_services, async_unregister_services
from .signing import MediaTokenSigner
from .views import async_register_views
from .ws_api import async_register_ws_commands

_LOGGER = logging.getLogger(__name__)
_REGISTERED_FLAG = "_frigate_station_registered"


@dataclass(slots=True)
class FrigateStationRuntime:
    """Runtime objects for a configured Frigate Station entry."""

    client: FrigateApiClient
    coordinator: FrigateStationCoordinator
    signer: MediaTokenSigner
    operation_mode: str
    media_token_ttl: int
    min_free_disk_percent: float = DEFAULT_MIN_FREE_DISK_PERCENT
    export_retention_days: int = DEFAULT_EXPORT_RETENTION_DAYS
    dispatcher: FrigateEventDispatcher | None = None
    mqtt_bridge: FrigateMqttBridge | None = None
    loaded_platforms: tuple[str, ...] = ()
    official_frigate_coexistence_detected: bool = False
    official_frigate_entry_ids: tuple[str, ...] = ()
    last_bridge_cleanup_count: int = 0


def resolve_entry_operation_mode(entry: ConfigEntry) -> str:
    """Resolve and normalize the effective operation mode for a config entry."""
    raw_mode = entry.options.get(
        CONF_OPERATION_MODE,
        entry.data.get(CONF_OPERATION_MODE, DEFAULT_OPERATION_MODE),
    )
    return normalize_operation_mode(raw_mode)


def _detect_official_frigate_entries(hass: HomeAssistant) -> tuple[str, ...]:
    """Return config entry IDs of any active (non-disabled) official 'frigate' integration."""
    config_entries = getattr(hass, "config_entries", None)
    if config_entries is None or not hasattr(config_entries, "async_entries"):
        return ()
    try:
        entries = config_entries.async_entries("frigate")
    except Exception:  # noqa: BLE001
        return ()
    if not isinstance(entries, (list, tuple, set)):
        return ()
    return tuple(
        str(getattr(item, "entry_id", ""))
        for item in entries
        if getattr(item, "entry_id", None)
        and getattr(item, "domain", "frigate") == "frigate"
        and getattr(item, "disabled_by", None) is None
    )


async def async_cleanup_bridge_mode_entities(
    hass: HomeAssistant,
    entry: ConfigEntry,
) -> int:
    """Remove frigate_station entity & orphaned device registry entries in ui_bridge mode."""
    try:
        from homeassistant.helpers import device_registry as dr
        from homeassistant.helpers import entity_registry as er
    except ImportError:
        return 0

    ent_reg = er.async_get(hass)
    dev_reg = dr.async_get(hass)
    if ent_reg is None:
        return 0

    removed_count = 0
    for ent_entry in list(er.async_entries_for_config_entry(ent_reg, entry.entry_id)):
        if getattr(ent_entry, "platform", None) == DOMAIN:
            ent_reg.async_remove(ent_entry.entity_id)
            removed_count += 1

    removed_devices = 0
    if dev_reg is not None:
        for device in list(dr.async_entries_for_config_entry(dev_reg, entry.entry_id)):
            config_entries = set(getattr(device, "config_entries", set()) or set())
            identifiers = set(getattr(device, "identifiers", set()) or set())
            has_foreign_identifier = any(
                isinstance(ident, tuple) and len(ident) >= 1 and ident[0] != DOMAIN
                for ident in identifiers
            )
            if config_entries <= {entry.entry_id} and not has_foreign_identifier:
                if hasattr(dev_reg, "async_remove_device"):
                    dev_reg.async_remove_device(device.id)
                    removed_devices += 1
            elif hasattr(dev_reg, "async_update_device"):
                dev_reg.async_update_device(
                    device.id, remove_config_entry_id=entry.entry_id
                )

    if removed_count or removed_devices:
        _LOGGER.info(
            "Cleaned up %d frigate_station entities and %d orphaned devices for ui_bridge entry %s",
            removed_count,
            removed_devices,
            entry.entry_id,
        )
    return removed_count


async def _async_load_or_create_signer(hass: HomeAssistant) -> MediaTokenSigner:
    store: Store[dict[str, str]] = Store(hass, STORAGE_VERSION, STORAGE_KEY_SIGNING)
    stored = await store.async_load()
    if isinstance(stored, dict) and isinstance(stored.get("key_hex"), str):
        try:
            return MediaTokenSigner.from_hex(stored["key_hex"])
        except ValueError:
            pass

    signer = MediaTokenSigner()
    await store.async_save({"key_hex": signer.key_hex})
    return signer


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Frigate Station from a config entry."""
    hass.data.setdefault(DOMAIN, {})

    base_url = str(entry.data[CONF_BASE_URL])
    token = str(entry.data.get(CONF_TOKEN, "") or "") or None
    verify_ssl = bool(
        entry.options.get(
            CONF_VERIFY_SSL, entry.data.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL)
        )
    )
    operation_mode = resolve_entry_operation_mode(entry)
    raw_ttl = entry.options.get(
        CONF_MEDIA_TOKEN_TTL,
        entry.data.get(CONF_MEDIA_TOKEN_TTL, DEFAULT_MEDIA_TOKEN_TTL),
    )
    media_token_ttl = max(1, min(int(raw_ttl), MAX_MEDIA_TOKEN_TTL))
    min_free_disk_percent, export_retention_days = clamp_disk_policy(
        entry.options.get(
            CONF_MIN_FREE_DISK_PERCENT,
            entry.data.get(CONF_MIN_FREE_DISK_PERCENT, DEFAULT_MIN_FREE_DISK_PERCENT),
        ),
        entry.options.get(
            CONF_EXPORT_RETENTION_DAYS,
            entry.data.get(CONF_EXPORT_RETENTION_DAYS, DEFAULT_EXPORT_RETENTION_DAYS),
        ),
    )

    session = async_get_clientsession(hass, verify_ssl=verify_ssl)
    client = FrigateApiClient(
        session,
        base_url,
        token=token,
        verify_ssl=verify_ssl,
    )
    retention_days = entry.options.get(
        CONF_EXPORT_RETENTION_DAYS,
        entry.data.get(CONF_EXPORT_RETENTION_DAYS, DEFAULT_EXPORT_RETENTION_DAYS),
    )
    auto_cleanup_exports = bool(
        entry.options.get(
            CONF_AUTO_CLEANUP_EXPORTS,
            entry.data.get(CONF_AUTO_CLEANUP_EXPORTS, DEFAULT_AUTO_CLEANUP_EXPORTS),
        )
    )
    coordinator = FrigateStationCoordinator(
        hass,
        client,
        export_retention_days=retention_days,
        auto_cleanup_exports=auto_cleanup_exports,
    )
    await coordinator.async_config_entry_first_refresh()
    coordinator.start_auto_cleanup(entry)
    entry.async_on_unload(coordinator.stop_auto_cleanup)

    signer = await _async_load_or_create_signer(hass)

    mqtt_prefix = str(
        entry.options.get(
            CONF_MQTT_PREFIX,
            entry.data.get(CONF_MQTT_PREFIX, DEFAULT_MQTT_PREFIX),
        )
    ).strip() or DEFAULT_MQTT_PREFIX
    dispatcher = FrigateEventDispatcher(
        hass,
        entry.entry_id,
        signer,
        operation_mode=operation_mode,
        media_token_ttl=media_token_ttl,
    )
    mqtt_bridge = FrigateMqttBridge(
        hass,
        entry.entry_id,
        mqtt_prefix,
        coordinator,
        dispatcher,
        operation_mode=operation_mode,
    )
    await mqtt_bridge.async_start()

    official_entries = _detect_official_frigate_entries(hass)
    coexistence_detected = len(official_entries) > 0
    if operation_mode == MODE_FULL and coexistence_detected:
        _LOGGER.warning(
            "Frigate Station is starting in 'full' mode alongside official 'frigate' config entries %s; "
            "switch to 'ui_bridge' or disable the official integration to avoid duplicate HA entities.",
            list(official_entries),
        )

    runtime = FrigateStationRuntime(
        client=client,
        coordinator=coordinator,
        signer=signer,
        operation_mode=operation_mode,
        media_token_ttl=media_token_ttl,
        min_free_disk_percent=min_free_disk_percent,
        export_retention_days=export_retention_days,
        dispatcher=dispatcher,
        mqtt_bridge=mqtt_bridge,
        loaded_platforms=(),
        official_frigate_coexistence_detected=coexistence_detected,
        official_frigate_entry_ids=official_entries,
    )
    hass.data[DOMAIN][entry.entry_id] = runtime
    entry.runtime_data = runtime

    if not hass.data[DOMAIN].get(_REGISTERED_FLAG):
        async_register_ws_commands(hass)
        async_register_views(hass)
        await async_register_panel(hass)
        hass.data[DOMAIN][_REGISTERED_FLAG] = True

    async_register_services(hass)

    if operation_mode == MODE_FULL:
        try:
            await hass.config_entries.async_forward_entry_setups(entry, FULL_PLATFORMS)
            runtime.loaded_platforms = FULL_PLATFORMS
        except Exception:
            runtime.loaded_platforms = ()
            hass.data[DOMAIN].pop(entry.entry_id, None)
            entry.runtime_data = None
            coordinator.stop_auto_cleanup()
            await mqtt_bridge.async_stop()
            remaining = any(
                isinstance(val, FrigateStationRuntime)
                for val in hass.data[DOMAIN].values()
            )
            if not remaining and hass.data[DOMAIN].get(_REGISTERED_FLAG):
                await async_unregister_panel(hass)
                async_unregister_services(hass)
                hass.data[DOMAIN][_REGISTERED_FLAG] = False
            raise
    else:
        runtime.loaded_platforms = ()
        runtime.last_bridge_cleanup_count = await async_cleanup_bridge_mode_entities(
            hass, entry
        )

    entry.async_on_unload(entry.add_update_listener(_async_reload_entry))
    return True


async def _async_reload_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a Frigate Station config entry."""
    domain_data = hass.data.get(DOMAIN, {})
    runtime = domain_data.get(entry.entry_id)
    if isinstance(runtime, FrigateStationRuntime) and runtime.loaded_platforms:
        unload_ok = await hass.config_entries.async_unload_platforms(
            entry, list(runtime.loaded_platforms)
        )
        if not unload_ok:
            return False
        runtime.loaded_platforms = ()

    domain_data.pop(entry.entry_id, None)
    entry.runtime_data = None
    if isinstance(runtime, FrigateStationRuntime):
        runtime.coordinator.stop_auto_cleanup()
    if isinstance(runtime, FrigateStationRuntime) and runtime.mqtt_bridge is not None:
        await runtime.mqtt_bridge.async_stop()
    remaining = any(
        isinstance(val, FrigateStationRuntime) for val in domain_data.values()
    )
    if not remaining and domain_data.get(_REGISTERED_FLAG):
        await async_unregister_panel(hass)
        async_unregister_services(hass)
        domain_data[_REGISTERED_FLAG] = False
    return True
