"""Unit and lifecycle tests for ui_bridge <-> full mode switching and 0-duplicate guarantees."""

from __future__ import annotations

import asyncio
import importlib
import logging
import types
from typing import Any
from unittest.mock import AsyncMock, MagicMock

import pytest
from homeassistant.components import mqtt, websocket_api
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import (
    device_registry as dr,
)
from homeassistant.helpers import (
    dispatcher as ha_dispatcher,
)
from homeassistant.helpers import (
    entity_registry as er,
)

from custom_components.frigate_station import (
    FrigateStationRuntime,
    async_setup_entry,
    async_unload_entry,
    resolve_entry_operation_mode,
)
from custom_components.frigate_station.api import FrigateApiClient
from custom_components.frigate_station.config_flow import (
    FrigateStationConfigFlow,
    FrigateStationOptionsFlow,
)
from custom_components.frigate_station.const import (
    ALL_SERVICES,
    CONF_BASE_URL,
    CONF_EXPORT_RETENTION_DAYS,
    CONF_MEDIA_TOKEN_TTL,
    CONF_MIN_FREE_DISK_PERCENT,
    CONF_MQTT_PREFIX,
    CONF_OPERATION_MODE,
    CONF_TOKEN,
    CONF_VERIFY_SSL,
    DOMAIN,
    FULL_PLATFORMS,
    MODE_FULL,
    MODE_UI_BRIDGE,
    normalize_operation_mode,
)
from custom_components.frigate_station.models import (
    FrigateExport,
    parse_config_summary,
    parse_stats,
)
from custom_components.frigate_station.ws_api import ws_config_get


def _homelab_config_payload() -> dict[str, Any]:
    """Return Homelab Frigate 0.18.2 config (4 cameras + coral + Autos + birdseye)."""
    return {
        "version": "0.18.2-cfa08c5",
        "face_recognition": {"enabled": True},
        "lpr": {"enabled": True, "known_plates": ["Car-A", "Car-B"]},
        "classification": {
            "custom": {
                "Autos": {
                    "enabled": True,
                    "threshold": 0.8,
                    "object_config": {
                        "objects": ["car"],
                        "classification_type": "attribute",
                    },
                }
            }
        },
        "birdseye": {"enabled": True, "mode": "objects", "restream": False},
        "go2rtc": {
            "streams": {
                "cam_front": {},
                "cam_carport": {},
                "cam_shed": {},
                "cam_garden": {},
            }
        },
        "cameras": {
            "cam_front": {
                "enabled": True,
                "detect": {"enabled": True, "width": 640, "height": 360, "fps": 5},
                "record": {"enabled": True, "retain": {"days": 7, "mode": "motion"}},
                "snapshots": {"enabled": True},
                "audio": {
                    "enabled": True,
                    "listen": ["bark", "fire_alarm", "speech", "yell"],
                },
                "motion": {
                    "enabled": True,
                    "threshold": 35,
                    "contour_area": 50,
                    "improve_contrast": True,
                },
                "objects": {"track": ["person", "car"]},
                "zones": {"einfahrt": {}, "strasse": {}},
                "onvif": {"host": "192.0.2.10", "autotracking": {"enabled": False}},
            },
            "cam_carport": {
                "enabled": True,
                "detect": {"enabled": True, "width": 640, "height": 360, "fps": 5},
                "record": {"enabled": True},
                "snapshots": {"enabled": True},
                "audio": {
                    "enabled": True,
                    "listen": ["bark", "fire_alarm", "speech", "yell"],
                },
                "motion": {
                    "enabled": True,
                    "threshold": 35,
                    "contour_area": 50,
                    "improve_contrast": True,
                },
                "objects": {"track": ["person", "car"]},
                "zones": {"strasse": {}, "einfahrt": {}, "hauseingang": {}},
                "onvif": {"host": "192.0.2.11", "autotracking": {"enabled": False}},
            },
            "cam_shed": {
                "enabled": True,
                "detect": {"enabled": True, "width": 640, "height": 360, "fps": 5},
                "record": {"enabled": True},
                "snapshots": {"enabled": True},
                "audio": {
                    "enabled": True,
                    "listen": ["bark", "fire_alarm", "speech", "yell", "grunt", "oink"],
                },
                "motion": {
                    "enabled": True,
                    "threshold": 35,
                    "contour_area": 50,
                    "improve_contrast": True,
                },
                "objects": {"track": ["person", "car"]},
                "zones": {"keine_person": {}},
                "onvif": {"host": "192.0.2.12", "autotracking": {"enabled": False}},
            },
            "cam_garden": {
                "enabled": True,
                "detect": {"enabled": True, "width": 640, "height": 360, "fps": 5},
                "record": {"enabled": True},
                "snapshots": {"enabled": True},
                "audio": {
                    "enabled": True,
                    "listen": ["bark", "fire_alarm", "speech", "yell", "grunt", "oink"],
                },
                "motion": {
                    "enabled": True,
                    "threshold": 35,
                    "contour_area": 50,
                    "improve_contrast": True,
                },
                "objects": {"track": ["person", "car"]},
                "zones": {},
                "onvif": {"host": "192.0.2.13", "autotracking": {"enabled": False}},
            },
        },
    }


def _homelab_stats_payload() -> dict[str, Any]:
    return {
        "service": {
            "uptime": 54321.0,
            "version": "0.18.2-cfa08c5",
            "latest_version": "0.18.4",
            "storage": {
                "/media/frigate/recordings": {
                    "total": 307200.0,
                    "used": 62519.0,
                    "free": 244681.0,
                    "mount_type": "zfs",
                },
                "/media/frigate/clips": {
                    "total": 307200.0,
                    "used": 62519.0,
                    "free": 244681.0,
                    "mount_type": "zfs",
                },
                "/tmp/cache": {
                    "total": 953.7,
                    "used": 18.5,
                    "free": 935.2,
                    "mount_type": "tmpfs",
                },
                "/dev/shm": {
                    "total": 256.0,
                    "used": 47.8,
                    "free": 208.2,
                    "mount_type": "tmpfs",
                },
            },
        },
        "detectors": {"coral": {"inference_speed": 8.59}},
        "cameras": {
            "cam_front": {
                "camera_fps": 20.0,
                "detection_fps": 5.0,
                "process_fps": 5.0,
                "skipped_fps": 0.0,
                "reconnects_last_hour": 0,
                "audio_dBFS": -42.1,
                "audio_rms": 110.2,
            },
            "cam_carport": {
                "camera_fps": 20.0,
                "detection_fps": 5.0,
                "process_fps": 5.0,
                "skipped_fps": 0.0,
                "reconnects_last_hour": 0,
                "audio_dBFS": -46.0,
                "audio_rms": 90.0,
            },
            "cam_shed": {
                "camera_fps": 15.0,
                "detection_fps": 5.0,
                "process_fps": 5.0,
                "skipped_fps": 0.0,
                "reconnects_last_hour": 1,
                "audio_dBFS": -48.0,
                "audio_rms": 70.0,
            },
            "cam_garden": {
                "camera_fps": 0.0,
                "detection_fps": 0.0,
                "process_fps": 0.0,
                "skipped_fps": 0.0,
                "reconnects_last_hour": 5,
                "audio_dBFS": 0.0,
                "audio_rms": 0.0,
            },
        },
    }


def _make_homelab_client() -> MagicMock:
    client = MagicMock(spec=FrigateApiClient)
    client.base_url = "http://frigate.example.local:5000"
    stats = parse_stats(_homelab_stats_payload())
    cfg = parse_config_summary(
        _homelab_config_payload(), version="0.18.2-cfa08c5", stats=stats
    )
    client.async_get_version = AsyncMock(return_value="0.18.2-cfa08c5")
    client.async_get_stats = AsyncMock(return_value=stats)
    client.async_get_config = AsyncMock(return_value=cfg)
    client.async_get_events = AsyncMock(return_value=[])
    client.async_get_reviews = AsyncMock(return_value=[])

    async def _ptz_info(cam: str) -> dict[str, Any]:
        if cam == "cam_garden":
            return {}
        return {"features": ["pt", "pt-r"], "presets": ["aussichtspunkt 1"]}

    client.async_get_ptz_info = AsyncMock(side_effect=_ptz_info)
    client.async_get_exports = AsyncMock(
        return_value=[FrigateExport("exp-old", "cam_front", "old", date=100.0)]
    )
    return client


def _seed_official_frigate_entities(
    hass: HomeAssistant, *, disabled_by: str | None = None
) -> ConfigEntry:
    official_entry = ConfigEntry(
        entry_id="official-frigate-entry",
        domain="frigate",
        disabled_by=disabled_by,
    )
    ent_reg = er.async_get(hass)
    dev_reg = dr.async_get(hass)
    srv_dev = dev_reg.async_get_or_create(
        config_entry_id=official_entry.entry_id,
        identifiers={("frigate", "server")},
        name="Frigate Server",
    )
    for cam in ("cam_front", "cam_carport", "cam_shed", "cam_garden"):
        cam_dev = dev_reg.async_get_or_create(
            config_entry_id=official_entry.entry_id,
            identifiers={("frigate", cam)},
            name=cam,
        )
        ent_reg.async_get_or_create(
            "camera",
            "frigate",
            f"official:{cam}:camera",
            config_entry=official_entry,
            device_id=cam_dev.id,
            suggested_object_id=cam.lower(),
        )
        ent_reg.async_get_or_create(
            "binary_sensor",
            "frigate",
            f"official:{cam}:motion",
            config_entry=official_entry,
            device_id=cam_dev.id,
            suggested_object_id=f"{cam.lower()}_motion",
        )
    ent_reg.async_get_or_create(
        "sensor",
        "frigate",
        "official:server:coral",
        config_entry=official_entry,
        device_id=srv_dev.id,
        suggested_object_id="coral_inference_speed",
    )
    return official_entry


def _wire_real_platform_forwarder(hass: HomeAssistant) -> dict[str, list[Any]]:
    """Wire async_forward_entry_setups to execute all 9 platform modules and populate registries."""
    forwarded_entities: dict[str, list[Any]] = {}

    async def _forward(entry: ConfigEntry, platforms: tuple[str, ...] | list[str]) -> bool:
        ent_reg = er.async_get(hass)
        dev_reg = dr.async_get(hass)
        for platform_name in platforms:
            mod = importlib.import_module(
                f"custom_components.frigate_station.{platform_name}"
            )
            created: list[Any] = []
            await mod.async_setup_entry(hass, entry, created.extend)
            forwarded_entities[platform_name] = created
            for entity in created:
                dev_id = None
                dev_info = getattr(entity, "device_info", None)
                if isinstance(dev_info, dict) and dev_info.get("identifiers"):
                    dev = dev_reg.async_get_or_create(
                        config_entry_id=entry.entry_id,
                        identifiers=set(dev_info["identifiers"]),
                        name=dev_info.get("name"),
                    )
                    dev_id = dev.id
                ent_reg.async_get_or_create(
                    platform_name,
                    DOMAIN,
                    entity.unique_id,
                    config_entry=entry,
                    device_id=dev_id,
                    suggested_object_id=entity.unique_id,
                )
        return True

    hass.config_entries.async_forward_entry_setups = AsyncMock(side_effect=_forward)
    return forwarded_entities


def test_normalize_operation_mode_fail_closed_and_flows(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify invalid/unknown operation modes fail closed to 'ui_bridge' everywhere."""
    assert normalize_operation_mode("full") == MODE_FULL
    assert normalize_operation_mode(" FULL ") == MODE_FULL
    assert normalize_operation_mode("ui_bridge") == MODE_UI_BRIDGE
    assert normalize_operation_mode("") == MODE_UI_BRIDGE
    assert normalize_operation_mode(None) == MODE_UI_BRIDGE
    assert normalize_operation_mode("invalid_mode") == MODE_UI_BRIDGE
    assert normalize_operation_mode(123) == MODE_UI_BRIDGE

    mock_client = _make_homelab_client()
    monkeypatch.setattr(
        "custom_components.frigate_station.config_flow.FrigateApiClient",
        lambda *a, **kw: mock_client,
    )
    monkeypatch.setattr(
        "custom_components.frigate_station.config_flow.async_get_clientsession",
        lambda hass, verify_ssl=True: MagicMock(),
    )

    async def _run() -> None:
        flow = FrigateStationConfigFlow()
        res = await flow.async_step_user(
            {
                CONF_BASE_URL: "http://frigate.example.local:5000",
                CONF_OPERATION_MODE: "unexpected_mode",
            }
        )
        assert res["type"] == "create_entry"
        assert res["data"][CONF_OPERATION_MODE] == MODE_UI_BRIDGE

        bad_entry = ConfigEntry(
            entry_id="bad-mode-entry",
            data={CONF_BASE_URL: "http://frigate.example.local:5000", CONF_OPERATION_MODE: "corrupt"},
        )
        assert resolve_entry_operation_mode(bad_entry) == MODE_UI_BRIDGE

        opt_flow = FrigateStationOptionsFlow(bad_entry)
        opt_res = await opt_flow.async_step_init(
            {
                CONF_OPERATION_MODE: "bogus",
                CONF_MEDIA_TOKEN_TTL: 120,
                CONF_VERIFY_SSL: True,
                CONF_MIN_FREE_DISK_PERCENT: 5.0,
                CONF_EXPORT_RETENTION_DAYS: 30,
            }
        )
        assert opt_res["type"] == "create_entry"
        assert opt_res["data"][CONF_OPERATION_MODE] == MODE_UI_BRIDGE

    asyncio.run(_run())


def test_ui_bridge_guarantees_zero_duplicate_entities_and_zero_ha_signals(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify ui_bridge registers 0 entities across all 9 platforms, 0 duplicates, and 0 HA signals."""
    mock_client = _make_homelab_client()
    monkeypatch.setattr(
        "custom_components.frigate_station.FrigateApiClient",
        lambda *a, **kw: mock_client,
    )

    async def _run() -> None:
        mqtt.test_broker.clear()
        ha_dispatcher.recorded_signals.clear()

        hass = HomeAssistant()
        hass.config.components.add("mqtt")
        official_entry = _seed_official_frigate_entities(hass)
        hass.config_entries.async_entries = MagicMock(return_value=[official_entry])

        ent_reg = er.async_get(hass)
        dev_reg = dr.async_get(hass)
        assert len(er.async_entries_for_config_entry(ent_reg, official_entry.entry_id)) == 9
        assert len(dr.async_entries_for_config_entry(dev_reg, official_entry.entry_id)) == 5

        entry = ConfigEntry(
            entry_id="fs-bridge-only",
            data={
                CONF_BASE_URL: "http://frigate.example.local:5000",
                CONF_MQTT_PREFIX: "frigate",
                CONF_OPERATION_MODE: "unexpected_value_falls_back",
            },
        )
        assert await async_setup_entry(hass, entry) is True
        runtime: FrigateStationRuntime = hass.data[DOMAIN][entry.entry_id]
        assert runtime.operation_mode == MODE_UI_BRIDGE
        assert runtime.loaded_platforms == ()
        hass.config_entries.async_forward_entry_setups.assert_not_called()

        # Direct setup call on every platform must yield 0 entities in ui_bridge mode
        for platform_name in FULL_PLATFORMS:
            mod = importlib.import_module(
                f"custom_components.frigate_station.{platform_name}"
            )
            added: list[Any] = []
            await mod.async_setup_entry(hass, entry, added.extend)
            assert added == []

        # Registry still has 0 frigate_station entities & 0 devices; official entries untouched
        assert len(er.async_entries_for_config_entry(ent_reg, entry.entry_id)) == 0
        assert len(dr.async_entries_for_config_entry(dev_reg, entry.entry_id)) == 0
        assert len(er.async_entries_for_config_entry(ent_reg, official_entry.entry_id)) == 9
        assert len(dr.async_entries_for_config_entry(dev_reg, official_entry.entry_id)) == 5

        # Narrow ui_bridge MQTT topic set (no full-only topics)
        assert len(mqtt.test_broker) == 10
        assert "frigate/+/motion" in mqtt.test_broker
        assert "frigate/+/audio/+" not in mqtt.test_broker
        assert "frigate/+/classification/+" not in mqtt.test_broker
        assert "frigate/+/+" not in mqtt.test_broker

        # Incoming MQTT motion & audio do NOT dispatch HA entity signals in ui_bridge
        mqtt.test_broker["frigate/+/motion"][0](
            types.SimpleNamespace(topic="frigate/cam_front/motion", payload="ON")
        )
        mqtt.test_broker["frigate/+/audio/dBFS"][0](
            types.SimpleNamespace(topic="frigate/cam_front/audio/dBFS", payload="-41.0")
        )
        assert ha_dispatcher.recorded_signals == []

        # All 5 HA services remain available in ui_bridge
        for svc in ALL_SERVICES:
            assert hass.services.has_service(DOMAIN, svc)

        assert await async_unload_entry(hass, entry) is True

    asyncio.run(_run())


def test_options_flow_roundtrip_mode_switching_and_235_entity_cleanup(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify full OptionsFlow roundtrip ui_bridge -> full (235 entities) -> ui_bridge (0) -> full (235)."""
    mock_client = _make_homelab_client()
    monkeypatch.setattr(
        "custom_components.frigate_station.FrigateApiClient",
        lambda *a, **kw: mock_client,
    )

    async def _run() -> None:
        mqtt.test_broker.clear()
        hass = HomeAssistant()
        hass.config.components.add("mqtt")
        official_entry = _seed_official_frigate_entities(hass)
        hass.config_entries.async_entries = MagicMock(return_value=[official_entry])
        _wire_real_platform_forwarder(hass)

        entry = ConfigEntry(
            entry_id="fs-roundtrip",
            data={
                CONF_BASE_URL: "http://frigate.example.local:5000",
                CONF_TOKEN: "dummy-val-xyz",
                CONF_VERIFY_SSL: False,
                CONF_MQTT_PREFIX: "frigate",
                CONF_OPERATION_MODE: MODE_UI_BRIDGE,
                CONF_MEDIA_TOKEN_TTL: 180,
                CONF_MIN_FREE_DISK_PERCENT: 5.0,
                CONF_EXPORT_RETENTION_DAYS: 30,
            },
        )
        ent_reg = er.async_get(hass)
        dev_reg = dr.async_get(hass)

        async def _reload(entry_id: str) -> bool:
            assert entry_id == entry.entry_id
            assert await async_unload_entry(hass, entry) is True
            return await async_setup_entry(hass, entry)

        hass.config_entries.async_reload = AsyncMock(side_effect=_reload)

        # Phase 1: Initial setup in default ui_bridge mode -> 0 entities, 0 duplicates
        assert await async_setup_entry(hass, entry) is True
        assert len(er.async_entries_for_config_entry(ent_reg, entry.entry_id)) == 0

        # Phase 2: Switch ui_bridge -> full via OptionsFlow + update listener reload
        opt_flow = FrigateStationOptionsFlow(entry)
        opt_res = await opt_flow.async_step_init(
            {
                CONF_OPERATION_MODE: MODE_FULL,
                CONF_MEDIA_TOKEN_TTL: 180,
                CONF_VERIFY_SSL: False,
                CONF_MIN_FREE_DISK_PERCENT: 5.0,
                CONF_EXPORT_RETENTION_DAYS: 30,
            }
        )
        entry.options = opt_res["data"]
        update_cb = entry._on_unload[-1]
        mqtt.test_broker.clear()
        await update_cb(hass, entry)

        runtime_full: FrigateStationRuntime = hass.data[DOMAIN][entry.entry_id]
        assert runtime_full.operation_mode == MODE_FULL
        assert runtime_full.loaded_platforms == FULL_PLATFORMS
        fs_entries_full = er.async_entries_for_config_entry(ent_reg, entry.entry_id)
        assert len(fs_entries_full) == 235
        uids_full = [e.unique_id for e in fs_entries_full]
        eids_full = [e.entity_id for e in fs_entries_full]
        assert len(uids_full) == len(set(uids_full))
        assert len(eids_full) == len(set(eids_full))
        # No entity_id collision with official frigate entities
        official_eids = {
            e.entity_id for e in er.async_entries_for_config_entry(ent_reg, official_entry.entry_id)
        }
        assert official_eids.isdisjoint(set(eids_full))

        # Full-mode MQTT broker topics have zero overlap (10 topics, no +/motion or +/audio/dBFS)
        assert len(mqtt.test_broker) == 10
        assert "frigate/+/audio/+" in mqtt.test_broker
        assert "frigate/+/classification/+" in mqtt.test_broker
        assert "frigate/+/+" in mqtt.test_broker
        assert "frigate/+/motion" not in mqtt.test_broker
        assert "frigate/+/audio/dBFS" not in mqtt.test_broker
        assert "frigate/+/audio/rms" not in mqtt.test_broker

        # Deduplication guard prevents duplicate dispatch if broker delivers state twice
        ha_dispatcher.recorded_signals.clear()
        mqtt.test_broker["frigate/+/+/state"][0](
            types.SimpleNamespace(topic="frigate/cam_front/audio/state", payload="OFF")
        )
        mqtt.test_broker["frigate/+/+/state"][0](
            types.SimpleNamespace(topic="frigate/cam_front/audio/state", payload="OFF")
        )
        cam_state_signals = [
            s for s in ha_dispatcher.recorded_signals if s[0] == f"{DOMAIN}_mqtt_camera_state"
        ]
        assert len(cam_state_signals) == 1

        # Add a shared device bearing a foreign identifier + foreign config_entry to test isolation during cleanup
        shared_dev = dev_reg.async_get_or_create(
            config_entry_id="other-integration-entry",
            identifiers={("other_domain", "shared-nvr"), (DOMAIN, f"{entry.entry_id}:shared")},
            name="Shared Device",
        )
        shared_dev.config_entries.add(entry.entry_id)

        # Phase 3: Downgrade full -> ui_bridge via OptionsFlow
        opt_flow_down = FrigateStationOptionsFlow(entry)
        opt_res_down = await opt_flow_down.async_step_init(
            {
                CONF_OPERATION_MODE: MODE_UI_BRIDGE,
                CONF_MEDIA_TOKEN_TTL: 180,
                CONF_VERIFY_SSL: False,
                CONF_MIN_FREE_DISK_PERCENT: 5.0,
                CONF_EXPORT_RETENTION_DAYS: 30,
            }
        )
        entry.options = opt_res_down["data"]
        update_cb_down = entry._on_unload[-1]
        mqtt.test_broker.clear()
        await update_cb_down(hass, entry)

        hass.config_entries.async_unload_platforms.assert_awaited_once_with(
            entry, list(FULL_PLATFORMS)
        )
        runtime_bridge: FrigateStationRuntime = hass.data[DOMAIN][entry.entry_id]
        assert runtime_bridge.operation_mode == MODE_UI_BRIDGE
        assert runtime_bridge.loaded_platforms == ()
        assert runtime_bridge.last_bridge_cleanup_count == 235
        assert len(er.async_entries_for_config_entry(ent_reg, entry.entry_id)) == 0
        assert len(dr.async_entries_for_config_entry(dev_reg, entry.entry_id)) == 0
        # Foreign-identifier device still exists in registry (only config_entry_id unlinked)
        assert shared_dev.id in dev_reg.devices
        assert entry.entry_id not in shared_dev.config_entries
        # Official frigate entities & devices untouched
        assert len(er.async_entries_for_config_entry(ent_reg, official_entry.entry_id)) == 9
        assert len(dr.async_entries_for_config_entry(dev_reg, official_entry.entry_id)) == 5

        from custom_components.frigate_station.diagnostics import (
            async_get_config_entry_diagnostics,
        )

        diag = await async_get_config_entry_diagnostics(hass, entry)
        assert diag["runtime"]["last_bridge_cleanup_count"] == 235
        assert diag["runtime"]["loaded_platforms"] == []

        # Phase 4: Switch ui_bridge -> full again -> deterministic identical 235 unique_ids
        entry.options = {**entry.options, CONF_OPERATION_MODE: MODE_FULL}
        await entry._on_unload[-1](hass, entry)
        fs_entries_full_again = er.async_entries_for_config_entry(ent_reg, entry.entry_id)
        assert len(fs_entries_full_again) == 235
        assert sorted(e.unique_id for e in fs_entries_full_again) == sorted(uids_full)

        assert await async_unload_entry(hass, entry) is True

    asyncio.run(_run())


def test_coexistence_detection_ignores_disabled_official_frigate_entries(
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Verify disabled official 'frigate' entry does not trigger coexistence warning."""
    mock_client = _make_homelab_client()
    monkeypatch.setattr(
        "custom_components.frigate_station.FrigateApiClient",
        lambda *a, **kw: mock_client,
    )

    async def _run() -> None:
        hass = HomeAssistant()
        disabled_official = _seed_official_frigate_entities(hass, disabled_by="user")
        hass.config_entries.async_entries = MagicMock(return_value=[disabled_official])

        entry = ConfigEntry(
            entry_id="fs-cutover-clean",
            data={
                CONF_BASE_URL: "http://frigate.example.local:5000",
                CONF_OPERATION_MODE: MODE_FULL,
            },
        )
        caplog.clear()
        with caplog.at_level(logging.WARNING):
            assert await async_setup_entry(hass, entry) is True
        assert not any("official 'frigate'" in r.message for r in caplog.records)

        runtime: FrigateStationRuntime = hass.data[DOMAIN][entry.entry_id]
        assert runtime.official_frigate_coexistence_detected is False
        assert runtime.official_frigate_entry_ids == ()

        conn = websocket_api.ActiveConnection("alice", is_admin=True)
        await ws_config_get(hass, conn, {"id": 1, "type": "frigate_station/config/get"})
        cfg_payload = conn.results[-1][1]
        assert cfg_payload["operation_mode"] == MODE_FULL
        assert cfg_payload["loaded_platforms"] == list(FULL_PLATFORMS)
        assert cfg_payload["official_frigate_coexistence_detected"] is False

        assert await async_unload_entry(hass, entry) is True

        # Active official entry -> coexistence detected & exposed
        active_official = _seed_official_frigate_entities(hass, disabled_by=None)
        hass.config_entries.async_entries = MagicMock(
            return_value=[disabled_official, active_official]
        )
        caplog.clear()
        with caplog.at_level(logging.WARNING):
            assert await async_setup_entry(hass, entry) is True
        assert any("official 'frigate'" in r.message for r in caplog.records)
        runtime_active: FrigateStationRuntime = hass.data[DOMAIN][entry.entry_id]
        assert runtime_active.official_frigate_coexistence_detected is True
        assert runtime_active.official_frigate_entry_ids == (active_official.entry_id,)

        conn2 = websocket_api.ActiveConnection("alice", is_admin=True)
        await ws_config_get(hass, conn2, {"id": 2, "type": "frigate_station/config/get"})
        assert conn2.results[-1][1]["official_frigate_coexistence_detected"] is True

        assert await async_unload_entry(hass, entry) is True

    asyncio.run(_run())


def test_full_mode_platform_setup_failure_rolls_back_cleanly(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify failed async_forward_entry_setups in full mode rolls back runtime, MQTT, and services."""
    mock_client = _make_homelab_client()
    monkeypatch.setattr(
        "custom_components.frigate_station.FrigateApiClient",
        lambda *a, **kw: mock_client,
    )

    async def _run() -> None:
        mqtt.test_broker.clear()
        hass = HomeAssistant()
        hass.config.components.add("mqtt")
        hass.config_entries.async_forward_entry_setups = AsyncMock(
            side_effect=RuntimeError("platform setup failed")
        )

        entry = ConfigEntry(
            entry_id="fs-rollback",
            data={
                CONF_BASE_URL: "http://frigate.example.local:5000",
                CONF_OPERATION_MODE: MODE_FULL,
            },
        )
        with pytest.raises(RuntimeError, match="platform setup failed"):
            await async_setup_entry(hass, entry)

        assert entry.entry_id not in hass.data.get(DOMAIN, {})
        assert entry.runtime_data is None
        assert mqtt.test_unsub_calls  # MQTT bridge stopped on rollback
        for svc in ALL_SERVICES:
            assert not hass.services.has_service(DOMAIN, svc)

    asyncio.run(_run())
