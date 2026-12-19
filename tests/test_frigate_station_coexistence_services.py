"""Tests for Full/ui_bridge coexistence lifecycle, diagnostics, live state, and all 5 HA services."""

from __future__ import annotations

import asyncio
import json
import logging
import time
import types
from typing import Any
from unittest.mock import AsyncMock, MagicMock

import pytest
from homeassistant.components import mqtt, websocket_api
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from custom_components.frigate_station import (
    FrigateStationRuntime,
    async_setup_entry,
    async_unload_entry,
)
from custom_components.frigate_station.api import FrigateApiClient, FrigateApiError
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
)
from custom_components.frigate_station.coordinator import (
    FrigateStationCoordinator,
)
from custom_components.frigate_station.diagnostics import async_get_config_entry_diagnostics
from custom_components.frigate_station.models import (
    FrigateExport,
    parse_config_summary,
    parse_stats,
)
from custom_components.frigate_station.mqtt_bridge import (
    FrigateEventDispatcher,
    FrigateMqttBridge,
)
from custom_components.frigate_station.signing import MediaTokenSigner
from custom_components.frigate_station.ws_api import ws_ptz_command


def _sample_raw_config() -> dict[str, Any]:
    return {
        "version": "0.18.2-cfa08c5",
        "face_recognition": {"enabled": True},
        "lpr": {"enabled": True},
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
        "cameras": {
            "cam_front": {
                "enabled": True,
                "detect": {"enabled": True, "width": 640, "height": 360, "fps": 5},
                "record": {"enabled": True, "retain": {"days": 7, "mode": "motion"}},
                "snapshots": {"enabled": True},
                "audio": {"enabled": True, "listen": ["bark", "speech"]},
                "motion": {"enabled": True, "threshold": 35, "contour_area": 50, "improve_contrast": True},
                "objects": {"track": ["person", "car"]},
                "zones": {
                    "einfahrt": {"objects": ["person", "car"]},
                    "strasse": {"objects": ["car"]},
                },
                "onvif": {"host": "192.0.2.10", "autotracking": {"enabled": False}},
            },
            "cam_carport": {
                "enabled": True,
                "detect": {"enabled": True, "width": 640, "height": 360, "fps": 5},
                "record": {"enabled": True},
                "snapshots": {"enabled": True},
                "audio": {"enabled": True, "listen": ["bark", "speech"]},
                "motion": {"enabled": True, "threshold": 35, "contour_area": 50, "improve_contrast": True},
                "objects": {"track": ["person", "car"]},
                "zones": {
                    "strasse": {"objects": ["car"]},
                    "einfahrt": {"objects": ["person", "car"]},
                },
                "onvif": {"host": "192.0.2.11", "autotracking": {"enabled": False}},
            },
            "cam_living": {
                "enabled": True,
                "detect": {"enabled": True},
                "objects": {"track": ["person"]},
                "zones": {},
                "onvif": {},
            },
        },
    }


def _sample_raw_stats(*, free_mb: float = 244681.0) -> dict[str, Any]:
    return {
        "service": {
            "uptime": 12345.0,
            "version": "0.18.2-cfa08c5",
            "latest_version": "0.18.4",
            "storage": {
                "/media/frigate/recordings": {
                    "total": 307200.0,
                    "used": 307200.0 - free_mb,
                    "free": free_mb,
                    "mount_type": "zfs",
                }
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
                "audio_dBFS": -44.2,
                "audio_rms": 120.5,
            },
            "cam_carport": {
                "camera_fps": 20.0,
                "detection_fps": 5.0,
                "audio_dBFS": -50.0,
                "audio_rms": 80.0,
            },
        },
    }


def _make_mock_client(*, free_mb: float = 244681.0) -> MagicMock:
    client = MagicMock(spec=FrigateApiClient)
    client.base_url = "http://frigate.example.local:5000"
    stats = parse_stats(_sample_raw_stats(free_mb=free_mb))
    cfg = parse_config_summary(_sample_raw_config(), version="0.18.2-cfa08c5", stats=stats)
    client.async_get_stats = AsyncMock(return_value=stats)
    client.async_get_config = AsyncMock(return_value=cfg)
    client.async_get_events = AsyncMock(return_value=[])
    client.async_get_reviews = AsyncMock(return_value=[])
    client.async_create_export = AsyncMock(
        return_value={"success": True, "export_id": "exp-new-1", "message": "ok"}
    )
    client.async_send_ptz_command = AsyncMock(return_value=None)
    client.async_mark_reviewed = AsyncMock(return_value=None)
    client.async_get_exports = AsyncMock(return_value=[])
    client.async_delete_exports = AsyncMock(return_value=[])
    client.async_get_ptz_info = AsyncMock(return_value={"presets": ["aussichtspunkt 1"]})
    return client


def test_coexistence_mode_switching_and_cleanup(
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Verify ui_bridge=0 platforms, full=9 platforms + coexistence warning, and targeted cleanup."""
    mock_client = _make_mock_client()
    monkeypatch.setattr(
        "custom_components.frigate_station.FrigateApiClient",
        lambda *a, **kw: mock_client,
    )

    async def _run() -> None:
        hass = HomeAssistant()
        hass.config.components.add("mqtt")
        # Simulate an existing official 'frigate' integration entry & entity
        official_entry = ConfigEntry(entry_id="official-frigate-1", domain="frigate")
        hass.config_entries.async_entries = MagicMock(return_value=[official_entry])

        ent_reg = er.async_get(hass)
        dev_reg = dr.async_get(hass)
        official_dev = dev_reg.async_get_or_create(
            config_entry_id="official-frigate-1",
            identifiers={("frigate", "server")},
            name="Official Frigate",
        )
        ent_reg.async_get_or_create(
            "camera",
            "frigate",
            "official-cam-1",
            config_entry=official_entry,
            device_id=official_dev.id,
            suggested_object_id="cam_front",
        )

        # 1. Start in default ui_bridge mode -> 0 platforms, 5 services
        entry_bridge = ConfigEntry(
            entry_id="fs-entry-1",
            data={
                CONF_BASE_URL: "http://frigate.example.local:5000",
                CONF_TOKEN: "dummy-val-123",
                CONF_VERIFY_SSL: False,
                CONF_MQTT_PREFIX: "frigate",
                CONF_OPERATION_MODE: MODE_UI_BRIDGE,
                CONF_MEDIA_TOKEN_TTL: 180,
            },
        )
        assert await async_setup_entry(hass, entry_bridge) is True
        hass.config_entries.async_forward_entry_setups.assert_not_called()
        for svc in ALL_SERVICES:
            assert hass.services.has_service(DOMAIN, svc)

        # 2. Switch to full mode -> 9 platforms forwarded + coexistence warning logged
        entry_full = ConfigEntry(
            entry_id="fs-entry-1",
            data=entry_bridge.data,
            options={CONF_OPERATION_MODE: MODE_FULL},
        )
        assert await async_unload_entry(hass, entry_bridge) is True

        with caplog.at_level(logging.WARNING):
            assert await async_setup_entry(hass, entry_full) is True
        assert any("official 'frigate'" in rec.message for rec in caplog.records)
        hass.config_entries.async_forward_entry_setups.assert_awaited_once_with(
            entry_full, FULL_PLATFORMS
        )

        # Populate frigate_station entities/devices to test downgrade cleanup
        fs_dev = dev_reg.async_get_or_create(
            config_entry_id="fs-entry-1",
            identifiers={(DOMAIN, "fs-entry-1:server")},
            name="Frigate Station Server",
        )
        ent_reg.async_get_or_create(
            "camera",
            DOMAIN,
            "fs-entry-1:cam:cam_front:camera",
            config_entry=entry_full,
            device_id=fs_dev.id,
            suggested_object_id="fs_cam_front",
        )
        ent_reg.async_get_or_create(
            "sensor",
            DOMAIN,
            "fs-entry-1:server:uptime",
            config_entry=entry_full,
            device_id=fs_dev.id,
            suggested_object_id="fs_uptime",
        )

        diag = await async_get_config_entry_diagnostics(hass, entry_full)
        assert diag["entry"]["data"]["token"] == "**REDACTED**"
        assert diag["runtime"]["operation_mode"] == MODE_FULL
        assert diag["runtime"]["loaded_platforms"] == list(FULL_PLATFORMS)
        assert diag["runtime"]["registered_entity_count"] == 2
        assert diag["runtime"]["official_frigate_coexistence_detected"] is True
        assert diag["runtime"]["official_frigate_entry_ids"] == ["official-frigate-1"]

        # 3. Downgrade full -> ui_bridge: unloads platforms and cleans ONLY frigate_station entities
        assert await async_unload_entry(hass, entry_full) is True
        hass.config_entries.async_unload_platforms.assert_awaited_once_with(
            entry_full, list(FULL_PLATFORMS)
        )

        assert await async_setup_entry(hass, entry_bridge) is True
        assert len(er.async_entries_for_config_entry(ent_reg, "fs-entry-1")) == 0
        assert len(dr.async_entries_for_config_entry(dev_reg, "fs-entry-1")) == 0
        # Official frigate entity & device are completely untouched!
        assert len(er.async_entries_for_config_entry(ent_reg, "official-frigate-1")) == 1
        assert len(dr.async_entries_for_config_entry(dev_reg, "official-frigate-1")) == 1

        # Clean final unload removes services
        assert await async_unload_entry(hass, entry_bridge) is True
        for svc in ALL_SERVICES:
            assert not hass.services.has_service(DOMAIN, svc)

    asyncio.run(_run())


def test_services_export_ptz_review_and_cleanup(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify all 5 HA services including fail-closed 5% disk policy, PTZ MQTT/REST, and 30d cleanup."""
    mock_client = _make_mock_client(free_mb=244681.0)
    monkeypatch.setattr(
        "custom_components.frigate_station.FrigateApiClient",
        lambda *a, **kw: mock_client,
    )

    async def _run() -> None:
        mqtt.test_broker.clear()
        mqtt.async_publish.reset_mock()

        hass = HomeAssistant()
        hass.config.components.add("mqtt")
        entry = ConfigEntry(
            entry_id="svc-entry",
            data={
                CONF_BASE_URL: "http://frigate.example.local:5000",
                CONF_OPERATION_MODE: MODE_UI_BRIDGE,
                CONF_MIN_FREE_DISK_PERCENT: 5.0,
                CONF_EXPORT_RETENTION_DAYS: 30,
            },
        )
        assert await async_setup_entry(hass, entry) is True
        runtime: FrigateStationRuntime = hass.data[DOMAIN]["svc-entry"]

        # 1. export_clip happy path
        res = await hass.services.async_call(
            DOMAIN,
            "export_clip",
            {"camera": "cam_front", "lookback_seconds": 120, "name": "Test Clip"},
            blocking=True,
            return_response=True,
        )
        assert res["export_id"] == "exp-new-1"
        assert res["camera"] == "cam_front"
        assert res["disk_policy"]["exports_blocked"] is False
        mock_client.async_create_export.assert_awaited_once()

        # 2. export_clip blocked when live stats show < 5% free disk
        low_stats = parse_stats(_sample_raw_stats(free_mb=10000.0))  # ~3.25% < 5%
        mock_client.async_get_stats.return_value = low_stats
        with pytest.raises(ServiceValidationError, match="disk protection policy"):
            await hass.services.async_call(
                DOMAIN,
                "export_clip",
                {"camera": "cam_front", "start_time": 1700000000, "end_time": 1700000060},
                blocking=True,
                return_response=True,
            )

        # Fail-closed when live stats API errors
        mock_client.async_get_stats.side_effect = FrigateApiError("timeout")
        with pytest.raises(HomeAssistantError):
            await hass.services.async_call(
                DOMAIN,
                "export_clip",
                {"camera": "cam_front", "lookback_seconds": 30},
                blocking=True,
                return_response=True,
            )
        mock_client.async_get_stats.side_effect = None
        mock_client.async_get_stats.return_value = parse_stats(_sample_raw_stats())

        # 3. ptz_move via MQTT primary + auto-stop after duration
        ptz_res = await hass.services.async_call(
            DOMAIN,
            "ptz_move",
            {
                "camera": "cam_front",
                "direction": "left",
                "speed": 0.6,
                "duration_seconds": 0.01,
            },
            blocking=True,
            return_response=True,
        )
        assert ptz_res["transport"] == "mqtt"
        assert ptz_res["stopped"] is True
        published = [(c.args[1], c.args[2]) for c in mqtt.async_publish.call_args_list]
        assert published == [
            ("frigate/cam_front/ptz", "MOVE_LEFT"),
            ("frigate/cam_front/ptz", "STOP"),
        ]

        # Non-PTZ camera rejected
        with pytest.raises(ServiceValidationError, match="ONVIF PTZ"):
            await hass.services.async_call(
                DOMAIN,
                "ptz_move",
                {"camera": "cam_living", "direction": "up"},
                blocking=True,
                return_response=True,
            )

        # 4. ptz_preset with spaces + live_state update + traversal rejected
        preset_res = await hass.services.async_call(
            DOMAIN,
            "ptz_preset",
            {"camera": "cam_front", "preset": "aussichtspunkt 1"},
            blocking=True,
            return_response=True,
        )
        assert preset_res["preset"] == "aussichtspunkt 1"
        assert runtime.coordinator.live_state.cameras["cam_front"].active_ptz_preset == "aussichtspunkt 1"
        assert mqtt.async_publish.call_args_list[-1].args[2] == "preset_aussichtspunkt 1"

        with pytest.raises(ServiceValidationError):
            await hass.services.async_call(
                DOMAIN,
                "ptz_preset",
                {"camera": "cam_front", "preset": "../escape"},
                blocking=True,
                return_response=True,
            )

        # REST fallback when MQTT bridge disconnects
        await runtime.mqtt_bridge.async_stop()
        ptz_fb = await hass.services.async_call(
            DOMAIN,
            "ptz_move",
            {"camera": "cam_front", "direction": "zoom_in"},
            blocking=True,
            return_response=True,
        )
        assert ptz_fb["transport"] == "rest"
        mock_client.async_send_ptz_command.assert_awaited()

        # 5. mark_reviewed (explicit IDs + bulk camera mode)
        rev_res = await hass.services.async_call(
            DOMAIN,
            "mark_reviewed",
            {"review_ids": ["rev-1", "rev-2"], "reviewed": True},
            blocking=True,
            return_response=True,
        )
        assert rev_res["count"] == 2
        mock_client.async_mark_reviewed.assert_awaited_with(["rev-1", "rev-2"], reviewed=True)

        from custom_components.frigate_station.models import parse_review

        mock_client.async_get_reviews.return_value = [
            parse_review({"id": "rev-bulk-1", "camera": "cam_front", "severity": "alert"})
        ]
        bulk_res = await hass.services.async_call(
            DOMAIN,
            "mark_reviewed",
            {"camera": "cam_front", "before_timestamp": 1700000500.0},
            blocking=True,
            return_response=True,
        )
        assert bulk_res["updated_ids"] == ["rev-bulk-1"]

        with pytest.raises(ServiceValidationError):
            await hass.services.async_call(
                DOMAIN, "mark_reviewed", {}, blocking=True, return_response=True
            )

        # 6. cleanup_old_exports (30-day retention, skips in_progress & invalid date, respects dry_run)
        now = time.time()
        mock_client.async_get_exports.return_value = [
            FrigateExport("exp-old-1", "cam_front", "old", date=now - 40 * 86400),
            FrigateExport("exp-old-ip", "cam_front", "busy", date=now - 45 * 86400, in_progress=True),
            FrigateExport("exp-nodate", "cam_front", "nodate", date=0.0),
            FrigateExport("exp-recent", "cam_front", "new", date=now - 5 * 86400),
        ]
        dry_res = await hass.services.async_call(
            DOMAIN,
            "cleanup_old_exports",
            {"dry_run": True},
            blocking=True,
            return_response=True,
        )
        assert dry_res["deleted_ids"] == ["exp-old-1"]
        assert dry_res["skipped_in_progress"] == 1
        mock_client.async_delete_exports.assert_not_awaited()

        mock_client.async_delete_exports.return_value = ["exp-old-1"]
        real_res = await hass.services.async_call(
            DOMAIN,
            "cleanup_old_exports",
            {"retention_days": 30},
            blocking=True,
            return_response=True,
        )
        assert real_res["deleted_count"] == 1
        mock_client.async_delete_exports.assert_awaited_once_with(["exp-old-1"])

        await async_unload_entry(hass, entry)

    asyncio.run(_run())


def test_live_state_survives_rest_poll_and_full_mqtt_topics() -> None:
    """Verify full-mode MQTT topics populate FrigateLiveState and survive 30s REST refreshes."""
    mqtt.test_broker.clear()
    mqtt.async_publish.reset_mock()

    hass = HomeAssistant()
    hass.config.components.add("mqtt")
    client = _make_mock_client()
    coord = FrigateStationCoordinator(hass, client)

    async def _run() -> None:
        await coord.async_config_entry_first_refresh()
        signer = MediaTokenSigner(b"full-mode-mqtt-test-secret-32-bytes!")
        dispatcher = FrigateEventDispatcher(
            hass, "e-full", signer, operation_mode=MODE_FULL, media_token_ttl=180
        )
        bridge = FrigateMqttBridge(
            hass,
            "e-full",
            "frigate",
            coord,
            dispatcher,
            operation_mode=MODE_FULL,
            coalesce_seconds=0.0,
            audio_throttle_seconds=0.0,
        )
        assert await bridge.async_start() is True
        assert "frigate/+/audio/+" in mqtt.test_broker
        assert "frigate/+/classification/+" in mqtt.test_broker
        assert "frigate/+/+" in mqtt.test_broker
        assert "frigate/+/motion" not in mqtt.test_broker
        assert "frigate/+/audio/dBFS" not in mqtt.test_broker
        assert "frigate/+/audio/rms" not in mqtt.test_broker

        # Motion, total object counts, shared zone counts, audio sound, custom classification Autos
        mqtt.test_broker["frigate/+/+"][0](
            types.SimpleNamespace(topic="frigate/cam_front/motion", payload="ON")
        )
        mqtt.test_broker["frigate/+/+"][0](
            types.SimpleNamespace(topic="frigate/cam_front/person", payload="3")
        )
        mqtt.test_broker["frigate/+/+"][0](
            types.SimpleNamespace(topic="frigate/strasse/car", payload="2")
        )
        mqtt.test_broker["frigate/+/+/active"][0](
            types.SimpleNamespace(topic="frigate/strasse/car/active", payload="1")
        )
        mqtt.test_broker["frigate/+/audio/+"][0](
            types.SimpleNamespace(topic="frigate/cam_front/audio/bark", payload="ON")
        )
        mqtt.test_broker["frigate/+/classification/+"][0](
            types.SimpleNamespace(
                topic="frigate/cam_front/classification/Autos",
                payload=json.dumps({"state": "SUV", "score": 0.91}),
            )
        )
        mqtt.test_broker["frigate/tracked_object_update"][0](
            types.SimpleNamespace(
                topic="frigate/tracked_object_update",
                payload=json.dumps(
                    {"type": "lpr", "id": "ev-lpr-1", "camera": "cam_front", "text": "Car-A", "score": 0.96}
                ),
            )
        )
        mqtt.test_broker["frigate/+/+/state"][0](
            types.SimpleNamespace(topic="frigate/cam_front/motion_threshold/state", payload="42")
        )

        # Simulate a 30s REST coordinator refresh — MQTT live state MUST be preserved!
        await coord.async_config_entry_first_refresh()
        vorne = coord.live_state.cameras["cam_front"]
        carport = coord.live_state.cameras["cam_carport"]
        assert vorne.motion_active is True
        assert vorne.object_counts["person"] == 3
        assert vorne.zone_counts[("strasse", "car")] == 2
        assert carport.zone_counts[("strasse", "car")] == 2
        assert vorne.zone_active_counts[("strasse", "car")] == 1
        assert vorne.audio_detections["bark"] is True
        assert vorne.classifications["Autos"].value == "SUV"
        assert vorne.last_plate is not None and vorne.last_plate.value == "Car-A"

        # ws_ptz_command prefers MQTT when connected
        runtime = FrigateStationRuntime(
            client=client,
            coordinator=coord,
            signer=signer,
            operation_mode=MODE_FULL,
            media_token_ttl=180,
            dispatcher=dispatcher,
            mqtt_bridge=bridge,
        )
        hass.data[DOMAIN] = {"e-full": runtime}
        conn = websocket_api.ActiveConnection()
        await ws_ptz_command(
            hass,
            conn,
            {"id": 1, "type": "frigate_station/ptz/command", "camera": "cam_front", "action": "preset", "preset": "aussichtspunkt 1"},
        )
        assert conn.results == [(1, {"camera": "cam_front", "action": "preset", "ok": True})]
        assert mqtt.async_publish.call_args_list[-1].args == (
            hass,
            "frigate/cam_front/ptz",
            "preset_aussichtspunkt 1",
        )
        client.async_send_ptz_command.assert_not_awaited()

        await bridge.async_stop()

    asyncio.run(_run())
