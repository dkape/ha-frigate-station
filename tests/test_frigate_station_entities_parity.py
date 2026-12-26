"""Entity parity and platform tests against live Frigate 0.18.2-cfa08c5 Homelab fixture."""

from __future__ import annotations

import asyncio
import json
import types
from datetime import UTC, datetime
from typing import Any
from unittest.mock import AsyncMock, MagicMock

import pytest
from homeassistant.components.camera import CameraEntityFeature, WebRTCAnswer, WebRTCError
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError

from custom_components.frigate_station import (
    FrigateStationRuntime,
    binary_sensor,
    button,
    camera,
    image,
    number,
    select,
    sensor,
    switch,
    update,
)
from custom_components.frigate_station.api import (
    FrigateApiClient,
    FrigateApiError,
    FrigateNotFoundError,
)
from custom_components.frigate_station.const import DOMAIN, MODE_FULL, MODE_UI_BRIDGE
from custom_components.frigate_station.coordinator import FrigateStationCoordinator
from custom_components.frigate_station.models import (
    FrigateExport,
    RecognitionHit,
    parse_config_summary,
    parse_event,
    parse_stats,
)
from custom_components.frigate_station.mqtt_bridge import (
    FrigateEventDispatcher,
    FrigateMqttBridge,
)
from custom_components.frigate_station.signing import MediaTokenSigner


def _homelab_config_payload() -> dict[str, Any]:
    """Mirror live Frigate 0.18.2-cfa08c5 Homelab config (4 cameras + coral + Autos)."""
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
                "audio": {"enabled": True, "listen": ["bark", "fire_alarm", "speech", "yell"]},
                "motion": {"enabled": True, "threshold": 35, "contour_area": 50, "improve_contrast": True},
                "objects": {"track": ["person", "car"]},
                "zones": {"einfahrt": {}, "strasse": {}},
                "onvif": {"host": "192.0.2.10", "autotracking": {"enabled": False}},
            },
            "cam_carport": {
                "enabled": True,
                "detect": {"enabled": True, "width": 640, "height": 360, "fps": 5},
                "record": {"enabled": True},
                "snapshots": {"enabled": True},
                "audio": {"enabled": True, "listen": ["bark", "fire_alarm", "speech", "yell"]},
                "motion": {"enabled": True, "threshold": 35, "contour_area": 50, "improve_contrast": True},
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
                "motion": {"enabled": True, "threshold": 35, "contour_area": 50, "improve_contrast": True},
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
                "motion": {"enabled": True, "threshold": 35, "contour_area": 50, "improve_contrast": True},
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
                "/media/frigate/recordings": {"total": 307200.0, "used": 62519.0, "free": 244681.0, "mount_type": "zfs"},
                "/media/frigate/clips": {"total": 307200.0, "used": 62519.0, "free": 244681.0, "mount_type": "zfs"},
                "/tmp/cache": {"total": 953.7, "used": 18.5, "free": 935.2, "mount_type": "tmpfs"},
                "/dev/shm": {"total": 256.0, "used": 47.8, "free": 208.2, "mount_type": "tmpfs"},
            },
        },
        "detectors": {"coral": {"inference_speed": 8.59}},
        "cameras": {
            "cam_front": {"camera_fps": 20.0, "detection_fps": 5.0, "process_fps": 5.0, "skipped_fps": 0.0, "reconnects_last_hour": 0, "audio_dBFS": -42.1, "audio_rms": 110.2},
            "cam_carport": {"camera_fps": 20.0, "detection_fps": 5.0, "process_fps": 5.0, "skipped_fps": 0.0, "reconnects_last_hour": 0, "audio_dBFS": -46.0, "audio_rms": 90.0},
            "cam_shed": {"camera_fps": 15.0, "detection_fps": 5.0, "process_fps": 5.0, "skipped_fps": 0.0, "reconnects_last_hour": 1, "audio_dBFS": -48.0, "audio_rms": 70.0},
            "cam_garden": {"camera_fps": 0.0, "detection_fps": 0.0, "process_fps": 0.0, "skipped_fps": 0.0, "reconnects_last_hour": 5, "audio_dBFS": 0.0, "audio_rms": 0.0},
        },
    }


def _build_homelab_context(mode: str = MODE_FULL) -> tuple[HomeAssistant, ConfigEntry, FrigateStationRuntime, MagicMock]:
    hass = HomeAssistant()
    client = MagicMock(spec=FrigateApiClient)
    client.base_url = "http://frigate.example.local:5000"
    stats = parse_stats(_homelab_stats_payload())
    cfg = parse_config_summary(_homelab_config_payload(), version="0.18.2-cfa08c5", stats=stats)
    client.async_get_stats = AsyncMock(return_value=stats)
    client.async_get_config = AsyncMock(return_value=cfg)
    client.async_get_events = AsyncMock(return_value=[])
    client.async_get_reviews = AsyncMock(return_value=[])

    async def _ptz_info(cam: str) -> dict[str, Any]:
        if cam == "cam_garden":
            return {}
        return {"features": ["pt", "pt-r"], "presets": ["aussichtspunkt 1"]}

    client.async_get_ptz_info = AsyncMock(side_effect=_ptz_info)
    client.async_set_camera_feature = AsyncMock(return_value={"success": True})
    client.async_send_ptz_command = AsyncMock(return_value=None)
    client.async_restart = AsyncMock(return_value={"success": True})
    client.async_create_manual_event = AsyncMock(return_value={"event_id": "manual-1"})
    client.async_get_exports = AsyncMock(
        return_value=[FrigateExport("exp-old", "cam_front", "old", date=100.0)]
    )
    client.async_delete_exports = AsyncMock(return_value=["exp-old"])

    coord = FrigateStationCoordinator(hass, client)
    asyncio.run(coord.async_config_entry_first_refresh())

    signer = MediaTokenSigner(b"homelab-parity-secret-key-32-bytes!!")
    dispatcher = FrigateEventDispatcher(
        hass, "homelab-1", signer, operation_mode=mode, media_token_ttl=180
    )
    bridge = FrigateMqttBridge(
        hass, "homelab-1", "frigate", coord, dispatcher, operation_mode=mode
    )
    runtime = FrigateStationRuntime(
        client=client,
        coordinator=coord,
        signer=signer,
        operation_mode=mode,
        media_token_ttl=180,
        dispatcher=dispatcher,
        mqtt_bridge=bridge,
    )
    entry = ConfigEntry(entry_id="homelab-1", data={"operation_mode": mode})
    hass.data[DOMAIN] = {"homelab-1": runtime}
    entry.runtime_data = runtime
    return hass, entry, runtime, client


def test_homelab_entity_parity_counts_and_zero_duplicates() -> None:
    """Verify exact 235-entity Homelab parity in full mode and 0 entities in ui_bridge mode."""
    platforms = (
        ("camera", camera, 5),
        ("binary_sensor", binary_sensor, 55),
        ("sensor", sensor, 98),
        ("switch", switch, 41),
        ("number", number, 8),
        ("select", select, 5),
        ("image", image, 12),
        ("button", button, 10),
        ("update", update, 1),
    )

    # 1. ui_bridge mode -> 0 entities across all platforms
    hass_b, entry_b, _rt_b, _cl_b = _build_homelab_context(MODE_UI_BRIDGE)
    for _name, mod, _expected in platforms:
        added: list[Any] = []
        asyncio.run(mod.async_setup_entry(hass_b, entry_b, added.extend))
        assert added == []

    # 2. full mode -> exact parity counts + unique_id collision-free
    hass_f, entry_f, _rt_f, _cl_f = _build_homelab_context(MODE_FULL)
    all_entities: list[Any] = []
    for _name, mod, expected_count in platforms:
        added = []
        asyncio.run(mod.async_setup_entry(hass_f, entry_f, added.extend))
        assert len(added) == expected_count, f"{_name}: expected {expected_count}, got {len(added)}"
        all_entities.extend(added)

    assert len(all_entities) == 235
    unique_ids = [ent.unique_id for ent in all_entities]
    assert all(isinstance(uid, str) and uid.startswith("homelab-1:") for uid in unique_ids)
    assert len(unique_ids) == len(set(unique_ids)), "Duplicate unique_id detected!"


def test_camera_image_and_birdseye_resilience() -> None:
    """Verify camera WebRTC/snapshot/no-token-leak, cam_garden offline grace, and birdseye guard."""
    hass, entry, runtime, client = _build_homelab_context(MODE_FULL)
    cams: list[Any] = []
    asyncio.run(camera.async_setup_entry(hass, entry, cams.extend))
    by_uid = {c.unique_id: c for c in cams}

    vorne = by_uid["homelab-1:cam:cam_front:camera"]
    garten = by_uid["homelab-1:cam:cam_garden:camera"]
    birdseye_cam = by_uid["homelab-1:birdseye:camera"]

    async def _run() -> None:
        # No token or RTSP URL leaked via stream_source or extra_state_attributes
        assert await vorne.stream_source() is None
        assert "token" not in json.dumps(vorne.extra_state_attributes).lower()
        assert vorne.is_recording is True
        assert vorne.motion_detection_enabled is True

        # Snapshot works on online camera
        client.async_fetch_media = AsyncMock(return_value=(b"\xff\xd8jpeg", "image/jpeg"))
        assert await vorne.async_camera_image() == b"\xff\xd8jpeg"

        # Offline cam_garden raises FrigateApiError -> returns None gracefully
        client.async_fetch_media = AsyncMock(side_effect=FrigateApiError("timeout"))
        assert await garten.async_camera_image() is None

        # WebRTC forwards SDP offer
        client.async_go2rtc_webrtc_offer = AsyncMock(
            return_value=(b"v=0\r\na=answer", "application/sdp", 200)
        )
        sent: list[Any] = []
        await vorne.async_handle_async_webrtc_offer("v=0\r\noffer", "sess-1", sent.append)
        assert isinstance(sent[0], WebRTCAnswer)
        assert "a=answer" in sent[0].answer

        # Birdseye restream=False -> unavailable, 0 features, does NOT fetch /api/birdseye/latest.jpg
        assert birdseye_cam.available is False
        assert birdseye_cam.supported_features == CameraEntityFeature(0)
        client.async_fetch_media.reset_mock()
        assert await birdseye_cam.async_camera_image() is None
        client.async_fetch_media.assert_not_awaited()
        be_sent: list[Any] = []
        await birdseye_cam.async_handle_async_webrtc_offer("v=0", "sess-2", be_sent.append)
        assert isinstance(be_sent[0], WebRTCError)

        # image.py: best_person 404 returns None gracefully, event updates image_last_updated
        imgs: list[Any] = []
        await image.async_setup_entry(hass, entry, imgs.extend)
        img_by_uid = {i.unique_id: i for i in imgs}
        best_person = img_by_uid["homelab-1:cam:cam_front:image:best:person"]
        client.async_fetch_media = AsyncMock(side_effect=FrigateNotFoundError("404"))
        assert await best_person.async_image() is None
        runtime.coordinator.async_apply_mqtt_event(
            parse_event(
                {
                    "id": "ev-img-1",
                    "camera": "cam_front",
                    "label": "person",
                    "start_time": 1700000123.0,
                }
            )
        )
        assert best_person.image_last_updated == datetime.fromtimestamp(1700000123.0, tz=UTC)

    asyncio.run(_run())


def test_controls_sensors_update_and_granular_dispatcher() -> None:
    """Verify binary_sensor, sensor, switch, number, select, button, update, and dispatcher updates."""
    hass, entry, runtime, client = _build_homelab_context(MODE_FULL)

    async def _run() -> None:
        # Granular dispatcher listener on Motion binary sensor
        bs_list: list[Any] = []
        await binary_sensor.async_setup_entry(hass, entry, bs_list.extend)
        bs_map = {e.unique_id: e for e in bs_list}
        motion_vorne = bs_map["homelab-1:cam:cam_front:motion"]
        motion_vorne.hass = hass
        await motion_vorne.async_added_to_hass()
        assert motion_vorne.is_on is False
        runtime.coordinator.async_apply_live_motion("cam_front", True)
        runtime.dispatcher.dispatch_entity_update("camera", "cam_front", "motion")
        assert motion_vorne.is_on is True
        assert motion_vorne.state_writes == 1
        # Unrelated camera signal does NOT trigger extra state write
        runtime.dispatcher.dispatch_entity_update("camera", "cam_carport", "motion")
        assert motion_vorne.state_writes == 1

        # Cross-camera zone collision check (strasse on Vorne vs Carport)
        zone_vorne = bs_map["homelab-1:cam:cam_front:zone:strasse:car:occupancy"]
        zone_carport = bs_map["homelab-1:cam:cam_carport:zone:strasse:car:occupancy"]
        assert zone_vorne.unique_id != zone_carport.unique_id
        runtime.coordinator.async_apply_live_zone_count("strasse", "car", 1, active=True)
        assert zone_vorne.is_on is True
        assert zone_carport.is_on is True

        # Sensors: coral latency, Autos classification, Frigate Host storage, audio dBFS
        s_list: list[Any] = []
        await sensor.async_setup_entry(hass, entry, s_list.extend)
        s_map = {e.unique_id: e for e in s_list}
        assert s_map["homelab-1:server:detector:coral:inference_speed"].native_value == 8.59
        assert s_map["homelab-1:cam:cam_front:audio_dbfs"].native_value == -42.1
        storage_rec = s_map["homelab-1:server:storage:media_frigate_recordings:free_pct"]
        assert storage_rec.native_value == 79.6
        assert storage_rec.extra_state_attributes["mount_type"] == "zfs"

        runtime.coordinator.async_apply_live_recognition(
            "cam_front",
            "classification",
            RecognitionHit(value="Sedan", score=0.92, camera="cam_front"),
            model="Autos",
        )
        autos_sensor = s_map["homelab-1:cam:cam_front:classification:Autos"]
        assert autos_sensor.native_value == "Sedan"
        assert autos_sensor.extra_state_attributes["score"] == 0.92

        # Switches
        sw_list: list[Any] = []
        await switch.async_setup_entry(hass, entry, sw_list.extend)
        sw_map = {e.unique_id: e for e in sw_list}
        detect_sw = sw_map["homelab-1:cam:cam_front:switch:detect"]
        assert detect_sw.is_on is True
        await detect_sw.async_turn_off()
        client.async_set_camera_feature.assert_awaited_with("cam_front", "detect", "OFF")
        assert detect_sw.is_on is False

        be_sw = sw_map["homelab-1:birdseye:switch:enabled"]
        await be_sw.async_turn_off()
        client.async_set_camera_feature.assert_awaited_with("*", "birdseye", "OFF")
        assert be_sw.is_on is False

        # Numbers
        num_list: list[Any] = []
        await number.async_setup_entry(hass, entry, num_list.extend)
        num_map = {e.unique_id: e for e in num_list}
        thresh = num_map["homelab-1:cam:cam_front:number:motion_threshold"]
        assert thresh.native_value == 35.0
        await thresh.async_set_native_value(48.0)
        client.async_set_camera_feature.assert_awaited_with("cam_front", "motion_threshold", 48)
        assert thresh.native_value == 48.0

        # Selects (incl. cam_garden empty PTZ graceful degradation)
        sel_list: list[Any] = []
        await select.async_setup_entry(hass, entry, sel_list.extend)
        sel_map = {e.unique_id: e for e in sel_list}
        ptz_vorne = sel_map["homelab-1:cam:cam_front:select:ptz_preset"]
        ptz_garten = sel_map["homelab-1:cam:cam_garden:select:ptz_preset"]
        assert ptz_vorne.options == ["aussichtspunkt 1"]
        assert ptz_vorne.available is True
        assert ptz_garten.options == []
        assert ptz_garten.available is False

        await ptz_vorne.async_select_option("aussichtspunkt 1")
        assert ptz_vorne.current_option == "aussichtspunkt 1"
        with pytest.raises(ServiceValidationError):
            await ptz_vorne.async_select_option("nonexistent")

        be_mode = sel_map["homelab-1:birdseye:select:mode"]
        await be_mode.async_select_option("motion")
        client.async_set_camera_feature.assert_awaited_with("*", "birdseye_mode", "MOTION")

        # Buttons
        btn_list: list[Any] = []
        await button.async_setup_entry(hass, entry, btn_list.extend)
        btn_map = {e.unique_id: e for e in btn_list}
        await btn_map["homelab-1:server:button:restart"].async_press()
        client.async_restart.assert_awaited_once()
        await btn_map["homelab-1:server:button:cleanup_old_exports"].async_press()
        client.async_delete_exports.assert_awaited_once_with(["exp-old"])
        await btn_map["homelab-1:cam:cam_front:button:manual_snapshot"].async_press()
        client.async_create_manual_event.assert_awaited_once()
        await btn_map["homelab-1:cam:cam_front:button:ptz_stop"].async_press()
        client.async_send_ptz_command.assert_awaited_with(
            "cam_front", "stop", direction=None, speed=None, preset=None
        )

        # Update entity: version normalization & XSS-safe release_url
        upd_list: list[Any] = []
        await update.async_setup_entry(hass, entry, upd_list.extend)
        upd = upd_list[0]
        assert upd.supported_features == 0
        assert upd.installed_version == "0.18.2"
        assert upd.latest_version == "0.18.4"
        assert upd.release_url == "https://github.com/blakeblackshear/frigate/releases/tag/v0.18.4"

        # Malicious latest_service_version rejected by SAFE_SEMVER_TAG_RE
        malicious_stats = parse_stats(
            {
                **_homelab_stats_payload(),
                "service": {
                    **_homelab_stats_payload()["service"],
                    "latest_version": '0.18.4" onclick="alert(1)',
                },
            }
        )
        runtime.coordinator.async_apply_mqtt_stats(malicious_stats)
        assert upd.release_url is None

    asyncio.run(_run())


def test_peer_review_hardening_and_live_0182_zone_filter_parity() -> None:
    """Verify TA 4/4 peer-review fixes and exact live Frigate 0.18.2 zone-object parity."""
    from custom_components.frigate_station.services import (
        async_register_services,
        async_unregister_services,
    )
    from custom_components.frigate_station.ws_api import ws_ptz_command

    raw_cfg = _homelab_config_payload()
    # Mirror live Frigate 0.18.2-cfa08c5 zone object filter on cam_shed/keine_person
    raw_cfg["cameras"]["cam_front"]["zones"] = {
        "einfahrt": {"objects": ["person", "car"]},
        "strasse": {"objects": []},
    }
    raw_cfg["cameras"]["cam_carport"]["zones"] = {
        "strasse": {"objects": ["person", "car"]},
        "einfahrt": {"objects": ["person", "car"]},
        "hauseingang": {"objects": ["person", "car"]},
    }
    raw_cfg["cameras"]["cam_shed"]["zones"] = {
        "keine_person": {"objects": ["car"]},
    }

    hass = HomeAssistant()
    client = MagicMock(spec=FrigateApiClient)
    client.base_url = "http://frigate.example.local:5000"
    stats = parse_stats(_homelab_stats_payload())
    cfg = parse_config_summary(raw_cfg, version="0.18.2-cfa08c5", stats=stats)
    client.async_get_stats = AsyncMock(return_value=stats)
    client.async_get_config = AsyncMock(return_value=cfg)
    client.async_get_events = AsyncMock(return_value=[])
    client.async_get_reviews = AsyncMock(return_value=[])
    client.async_get_classification_attributes = AsyncMock(
        return_value={"Autos": ["Autos"]}
    )

    async def _ptz_info(cam: str) -> dict[str, Any]:
        if cam == "cam_garden":
            return {}
        return {"features": ["pt", "pt-r"], "presets": ["aussichtspunkt 1"]}

    client.async_get_ptz_info = AsyncMock(side_effect=_ptz_info)
    client.async_set_camera_feature = AsyncMock(return_value={"success": True})
    client.async_send_ptz_command = AsyncMock(return_value=None)

    coord = FrigateStationCoordinator(hass, client)
    signer = MediaTokenSigner(b"peer-review-parity-secret-32-bytes!!")
    dispatcher = FrigateEventDispatcher(
        hass, "homelab-live", signer, operation_mode=MODE_FULL, media_token_ttl=180
    )
    bridge = FrigateMqttBridge(
        hass, "homelab-live", "frigate", coord, dispatcher, operation_mode=MODE_FULL
    )
    runtime = FrigateStationRuntime(
        client=client,
        coordinator=coord,
        signer=signer,
        operation_mode=MODE_FULL,
        media_token_ttl=180,
        dispatcher=dispatcher,
        mqtt_bridge=bridge,
    )
    entry = ConfigEntry(entry_id="homelab-live", data={"operation_mode": MODE_FULL})
    hass.data[DOMAIN] = {"homelab-live": runtime}
    entry.runtime_data = runtime

    async def _run() -> None:
        await coord.async_config_entry_first_refresh()

        # 1. Exact live 0.18.2 entity count with zone object filter (233 entities, 0 duplicates)
        platforms = (
            ("camera", camera, 5),
            ("binary_sensor", binary_sensor, 54),
            ("sensor", sensor, 97),
            ("switch", switch, 41),
            ("number", number, 8),
            ("select", select, 5),
            ("image", image, 12),
            ("button", button, 10),
            ("update", update, 1),
        )
        all_entities: list[Any] = []
        by_platform: dict[str, dict[str, Any]] = {}
        for name, mod, expected_count in platforms:
            added: list[Any] = []
            await mod.async_setup_entry(hass, entry, added.extend)
            assert len(added) == expected_count, f"{name}: expected {expected_count}, got {len(added)}"
            all_entities.extend(added)
            by_platform[name] = {ent.unique_id: ent for ent in added}

        assert len(all_entities) == 233
        uids = [ent.unique_id for ent in all_entities]
        assert len(uids) == len(set(uids))
        assert "homelab-live:cam:cam_shed:zone:keine_person:person:occupancy" not in by_platform["binary_sensor"]
        assert "homelab-live:cam:cam_shed:zone:keine_person:car:occupancy" in by_platform["binary_sensor"]
        assert "homelab-live:cam:cam_shed:zone:keine_person:all:occupancy" in by_platform["binary_sensor"]
        assert "homelab-live:cam:cam_shed:zone:keine_person:person:count" not in by_platform["sensor"]
        assert "homelab-live:cam:cam_shed:zone:keine_person:car:count" in by_platform["sensor"]

        # 2. enabled switch does NOT lock itself out when camera is turned OFF
        enabled_sw = by_platform["switch"]["homelab-live:cam:cam_front:switch:enabled"]
        detect_sw = by_platform["switch"]["homelab-live:cam:cam_front:switch:detect"]
        assert enabled_sw.available is True
        assert detect_sw.available is True
        await enabled_sw.async_turn_off()
        assert enabled_sw.is_on is False
        assert enabled_sw.available is True
        assert detect_sw.available is False
        await enabled_sw.async_turn_on()
        assert enabled_sw.is_on is True
        assert detect_sw.available is True

        # 3. FrigateLatestImage updates image_last_updated on live motion
        latest_img = by_platform["image"]["homelab-live:cam:cam_front:image:latest"]
        initial_ts = latest_img.image_last_updated
        assert initial_ts is not None
        await asyncio.sleep(0.01)
        coord.async_apply_live_motion("cam_front", True)
        motion_ts = latest_img.image_last_updated
        assert motion_ts is not None
        assert motion_ts > initial_ts

        # 4. "all" occupancy & count entities react to per-label MQTT dispatcher updates
        occ_all = by_platform["binary_sensor"]["homelab-live:cam:cam_front:occupancy:all"]
        cnt_all = by_platform["sensor"]["homelab-live:cam:cam_front:count:all:total"]
        zone_all = by_platform["binary_sensor"]["homelab-live:cam:cam_front:zone:strasse:all:occupancy"]
        for ent in (occ_all, cnt_all, zone_all):
            ent.hass = hass
            await ent.async_added_to_hass()

        coord.async_apply_live_object_count("cam_front", "person", 2, active=True)
        coord.async_apply_live_object_count("cam_front", "person", 2, active=False)
        dispatcher.dispatch_entity_update("camera", "cam_front", "count:person")
        assert occ_all.state_writes == 1
        assert occ_all.is_on is True
        assert cnt_all.state_writes == 1
        assert cnt_all.native_value == 2

        coord.async_apply_live_zone_count("strasse", "car", 1, active=True)
        dispatcher.dispatch_entity_update("camera", "cam_front", "zone:strasse:car")
        assert zone_all.state_writes == 1
        assert zone_all.is_on is True

        # 5. Custom classification attributes hydrated from /api/classification/attributes
        autos_sensor = by_platform["sensor"]["homelab-live:cam:cam_front:classification:Autos"]
        assert autos_sensor.extra_state_attributes["attributes"] == ["Autos"]

        # 6. PTZ cancellation sends STOP (shielded) & WS preset updates select entity reactively
        async_register_services(hass)
        try:
            task = asyncio.create_task(
                hass.services.async_call(
                    DOMAIN,
                    "ptz_move",
                    {"camera": "cam_front", "direction": "left", "duration_seconds": 5.0},
                    blocking=True,
                    return_response=True,
                )
            )
            await asyncio.sleep(0.02)
            task.cancel()
            with pytest.raises(asyncio.CancelledError):
                await task
            stop_calls = [
                c
                for c in client.async_send_ptz_command.await_args_list
                if c.args[:2] == ("cam_front", "stop")
            ]
            assert len(stop_calls) == 1
        finally:
            async_unregister_services(hass)

        ptz_select = by_platform["select"]["homelab-live:cam:cam_front:select:ptz_preset"]
        ptz_select.hass = hass
        await ptz_select.async_added_to_hass()
        conn = MagicMock()
        conn.user = types.SimpleNamespace(id="user-1", is_admin=False)
        await ws_ptz_command(
            hass,
            conn,
            {
                "id": 99,
                "type": f"{DOMAIN}/ptz/command",
                "camera": "cam_front",
                "action": "preset",
                "preset": "aussichtspunkt 1",
            },
        )
        conn.send_result.assert_called_once()
        assert ptz_select.current_option == "aussichtspunkt 1"
        assert ptz_select.state_writes == 1

    asyncio.run(_run())
