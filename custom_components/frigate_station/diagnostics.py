"""Diagnostics support for Frigate Station with secret redaction."""

from __future__ import annotations

from typing import Any, cast

from homeassistant.components.diagnostics import async_redact_data
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import CONF_TOKEN, DOMAIN

TO_REDACT: frozenset[str] = frozenset(
    {
        CONF_TOKEN,
        "password",
        "username",
        "signing_key",
        "key_hex",
        "authorization",
    }
)


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant,
    entry: ConfigEntry,
) -> dict[str, Any]:
    """Return redacted diagnostics for a Frigate Station config entry."""
    runtime = hass.data.get(DOMAIN, {}).get(entry.entry_id)
    coordinator = runtime.coordinator if runtime else None
    data = coordinator.data if coordinator else None

    registered_entity_count = 0
    try:
        from homeassistant.helpers import entity_registry as er

        ent_reg = er.async_get(hass)
        if ent_reg is not None:
            registered_entity_count = sum(
                1
                for ent in er.async_entries_for_config_entry(ent_reg, entry.entry_id)
                if getattr(ent, "platform", None) == DOMAIN
            )
    except ImportError:
        registered_entity_count = 0

    payload: dict[str, Any] = {
        "entry": {
            "entry_id": entry.entry_id,
            "title": entry.title,
            "data": async_redact_data(dict(entry.data), TO_REDACT),
            "options": async_redact_data(dict(entry.options), TO_REDACT),
        },
        "runtime": {
            "operation_mode": getattr(runtime, "operation_mode", "unknown")
            if runtime
            else "unknown",
            "loaded_platforms": list(getattr(runtime, "loaded_platforms", ()))
            if runtime
            else [],
            "registered_entity_count": registered_entity_count,
            "official_frigate_coexistence_detected": bool(
                getattr(runtime, "official_frigate_coexistence_detected", False)
            )
            if runtime
            else False,
            "official_frigate_entry_ids": list(
                getattr(runtime, "official_frigate_entry_ids", ())
            )
            if runtime
            else [],
            "last_bridge_cleanup_count": int(
                getattr(runtime, "last_bridge_cleanup_count", 0)
            )
            if runtime
            else 0,
            "mqtt_connected": bool(
                runtime and runtime.mqtt_bridge and runtime.mqtt_bridge.is_connected
            ),
        },
        "frigate": {
            "version": data.config.version if data else "unknown",
            "camera_count": len(data.config.cameras) if data else 0,
            "cameras": (
                {name: meta.to_dict() for name, meta in data.config.cameras.items()}
                if data
                else {}
            ),
            "stats": data.stats.to_dict() if data else {},
        },
    }
    return cast(dict[str, Any], async_redact_data(payload, TO_REDACT))
