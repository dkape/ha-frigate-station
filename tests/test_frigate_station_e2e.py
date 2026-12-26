"""End-to-End Integration Tests for Frigate Station (Backend + Proxy + Frontend Bundle)."""

from __future__ import annotations

import asyncio
import sys
import types
from pathlib import Path
from typing import Any
from unittest.mock import AsyncMock, MagicMock
from urllib.parse import parse_qs, urlparse

import pytest

_REPO_ROOT = Path(__file__).resolve().parent.parent
if str(_REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(_REPO_ROOT))

from tests.test_frigate_station_backend import _install_ha_and_aiohttp_stubs  # noqa: E402
from tests.test_frigate_station_frontend import _install_frontend_ha_stubs  # noqa: E402

_install_ha_and_aiohttp_stubs()
_install_frontend_ha_stubs()

from custom_components.frigate_station import (  # noqa: E402
    async_setup_entry,
    async_unload_entry,
)
from custom_components.frigate_station.api import FrigateApiClient  # noqa: E402
from custom_components.frigate_station.config_flow import FrigateStationConfigFlow  # noqa: E402
from custom_components.frigate_station.const import (  # noqa: E402
    CONF_BASE_URL,
    CONF_MEDIA_TOKEN_TTL,
    CONF_OPERATION_MODE,
    CONF_VERIFY_SSL,
    DOMAIN,
    PANEL_URL_PATH,
)
from custom_components.frigate_station.models import (  # noqa: E402
    parse_config_summary,
    parse_event,
    parse_review,
    parse_stats,
)
from custom_components.frigate_station.views import (  # noqa: E402
    FrigateEventMediaView,
    FrigateSnapshotView,
)
from custom_components.frigate_station.ws_api import (  # noqa: E402
    ws_config_get,
    ws_events_delete,
    ws_events_list,
    ws_events_retain,
    ws_ptz_command,
    ws_recordings_segments,
    ws_reviews_mark_reviewed,
    ws_system_stats,
)


class SimulatedFrigateServer:
    """In-memory Frigate 0.18.2 NVR simulator for full E2E backend+frontend tests."""

    def __init__(self) -> None:
        self.retained_events: set[str] = {"ev-car-a"}
        self.reviewed_ids: set[str] = set()
        self.deleted_events: set[str] = set()
        self.ptz_commands: list[tuple[str, str, dict[str, Any]]] = []

    def make_client(self) -> FrigateApiClient:
        client = MagicMock(spec=FrigateApiClient)
        client.async_get_version = AsyncMock(return_value="0.18.2")
        client.async_get_config = AsyncMock(
            return_value=parse_config_summary({
                "version": "0.18.2",
                "go2rtc": {"streams": {"cam_front": {}, "cam_carport": {}}},
                "cameras": {
                    "cam_front": {
                        "enabled": True,
                        "detect": {"enabled": True},
                        "record": {"enabled": True},
                        "snapshots": {"enabled": True},
                        "audio": {"enabled": True},
                        "zones": {"strasse": {}, "einfahrt": {}, "hauseingang": {}},
                        "objects": {"track": ["person", "car"]},
                        "onvif": {
                            "host": "198.51.100.111",
                            "autotracking": {"enabled": False},
                            "presets": ["Einfahrt", "Hoftor"],
                        },
                    },
                    "cam_carport": {
                        "enabled": True,
                        "detect": {"enabled": True},
                        "record": {"enabled": True},
                        "snapshots": {"enabled": True},
                        "audio": {"enabled": True},
                        "zones": {"strasse": {}, "einfahrt": {}},
                        "objects": {"track": ["person", "car"]},
                    },
                    "cam_garden": {
                        "enabled": True,
                        "detect": {"enabled": True},
                        "record": {"enabled": True},
                        "snapshots": {"enabled": False},
                        "audio": {"enabled": True},
                        "zones": {},
                        "objects": {"track": ["person"]},
                    },
                    "cam_shed": {
                        "enabled": False,
                        "detect": {"enabled": False},
                        "record": {"enabled": False},
                        "snapshots": {"enabled": False},
                        "audio": {"enabled": False},
                        "zones": {},
                        "objects": {"track": ["person"]},
                    },
                },
            }, version="0.18.2")
        )
        client.async_get_stats = AsyncMock(
            return_value=parse_stats({
                "service": {
                    "uptime": 86400,
                    "version": "0.18.2",
                    "storage": {
                        "/media/frigate/recordings": {
                            "total": 65536,
                            "used": 60686,
                            "free": 4850,
                            "mount_type": "ext4",
                        }
                    },
                },
                "detectors": {"coral": {"inference_speed": 9.6, "pid": 42}},
                "cameras": {
                    "cam_front": {"camera_fps": 24.0, "detection_fps": 5.0},
                    "cam_carport": {"camera_fps": 20.0, "detection_fps": 5.0},
                    "cam_garden": {"camera_fps": 0.0, "detection_fps": 0.0},
                    "cam_shed": {"camera_fps": 0.0, "detection_fps": 0.0},
                },
            })
        )

        async def _list_events(**kwargs: Any) -> list[dict[str, Any]]:
            events = [
                {
                    "id": "ev-alice",
                    "camera": "cam_front",
                    "label": "person",
                    "sub_label": ["Alice", 0.94],
                    "data": {"score": 0.91, "top_score": 0.94, "description": "Alice am Tor"},
                    "start_time": 1765287400.0,
                    "end_time": 1765287428.0,
                    "has_clip": True,
                    "has_snapshot": True,
                    "retain_indefinitely": "ev-alice" in self.retained_events,
                    "zones": ["strasse", "einfahrt", "hauseingang"],
                },
                {
                    "id": "ev-car-a",
                    "camera": "cam_carport",
                    "label": "car",
                    "sub_label": ["Car-A", 0.97],
                    "data": {"score": 0.96, "top_score": 0.97, "description": "Car-A im Carport"},
                    "start_time": 1765287100.0,
                    "end_time": 1765287141.0,
                    "has_clip": True,
                    "has_snapshot": True,
                    "retain_indefinitely": "ev-car-a" in self.retained_events,
                    "zones": ["strasse", "einfahrt"],
                },
            ]
            filtered = [e for e in events if e["id"] not in self.deleted_events]
            if kwargs.get("sub_labels"):
                wanted = set(kwargs["sub_labels"])
                filtered = [
                    e for e in filtered
                    if isinstance(e.get("sub_label"), list) and e["sub_label"][0] in wanted
                ]
            return [parse_event(e) for e in filtered]

        async def _list_reviews(**_kwargs: Any) -> list[Any]:
            return [
                parse_review({
                    "id": "rev-1",
                    "camera": "cam_front",
                    "severity": "alert",
                    "start_time": 1765287400.0,
                    "end_time": 1765287428.0,
                    "has_been_reviewed": "rev-1" in self.reviewed_ids,
                    "data": {
                        "objects": ["person"],
                        "zones": ["einfahrt"],
                        "metadata": {"title": "Person im Vorgarten"},
                    },
                })
            ]

        async def _retain(event_id: str, retain: bool) -> bool:
            if retain:
                self.retained_events.add(event_id)
            else:
                self.retained_events.discard(event_id)
            return True

        async def _mark_reviewed(ids: list[str], reviewed: bool) -> bool:
            for item_id in ids:
                if reviewed:
                    self.reviewed_ids.add(item_id)
                else:
                    self.reviewed_ids.discard(item_id)
            return True

        async def _delete_event(event_id: str) -> bool:
            self.deleted_events.add(event_id)
            return True

        async def _ptz(camera: str, action: str, **kwargs: Any) -> dict[str, Any]:
            self.ptz_commands.append((camera, action, kwargs))
            return {"success": True, "camera": camera, "action": action}

        async def _segments(camera: str, after: float, before: float) -> list[dict[str, Any]]:
            return [
                {
                    "id": f"seg-{camera}-1",
                    "start_time": after,
                    "end_time": min(before, after + 300.0),
                    "duration": 300.0,
                    "motion": 12,
                    "objects": 2,
                    "events": 1,
                }
            ]

        async def _fetch_media(path: str, params: dict[str, Any] | None = None) -> tuple[bytes, str]:
            if path.endswith(".jpg"):
                return (b"\xff\xd8\xff\xe0MOCK_JPEG", "image/jpeg")
            if path.endswith(".mp4"):
                return (b"\x00\x00\x00\x18ftypmp42MOCK_MP4", "video/mp4")
            return (b"MOCK_MEDIA", "application/octet-stream")

        from contextlib import asynccontextmanager

        from custom_components.frigate_station.api import UpstreamMediaStream

        @asynccontextmanager
        async def _open_media_stream(
            path: str,
            *,
            method: str = "GET",
            params: dict[str, Any] | None = None,
            range_header: str | None = None,
        ):
            payload = b"\x00\x00\x00\x18ftypmp42MOCK_MP4"
            status = 206 if range_header else 200
            headers = {
                "Content-Type": "video/mp4",
                "Accept-Ranges": "bytes",
                "Content-Length": str(len(payload)),
            }
            if range_header:
                headers["Content-Range"] = f"bytes 0-{len(payload) - 1}/{len(payload)}"

            class _FakeContent:
                async def iter_chunked(self, size: int):
                    if method != "HEAD":
                        yield payload

            fake_resp = types.SimpleNamespace(content=_FakeContent())
            yield UpstreamMediaStream(
                status=status,
                headers=headers,
                content_type="video/mp4",
                _response=fake_resp,
            )

        client.async_get_events = AsyncMock(side_effect=_list_events)
        client.async_get_reviews = AsyncMock(side_effect=_list_reviews)
        client.async_set_event_retain = AsyncMock(side_effect=_retain)
        client.async_mark_reviewed = AsyncMock(side_effect=_mark_reviewed)
        client.async_delete_event = AsyncMock(side_effect=_delete_event)
        client.async_send_ptz_command = AsyncMock(side_effect=_ptz)
        client.async_get_recording_segments = AsyncMock(side_effect=_segments)
        client.async_fetch_media = AsyncMock(side_effect=_fetch_media)
        client.async_open_media_stream = _open_media_stream
        client.async_close = AsyncMock()
        return client


def _make_ws_conn(user_id: str = "user-1", *, is_admin: bool = True) -> MagicMock:
    conn = MagicMock()
    conn.user = MagicMock()
    conn.user.id = user_id
    conn.user.is_admin = is_admin
    conn.send_result = MagicMock()
    conn.send_error = MagicMock()
    return conn


def _make_http_request(
    hass: Any,
    signed_url: str,
    *,
    method: str = "GET",
    headers: dict[str, str] | None = None,
) -> MagicMock:
    parsed = urlparse(signed_url)
    query = {k: v[0] for k, v in parse_qs(parsed.query).items()}
    req = MagicMock()
    req.app = {"hass": hass}
    req.path = parsed.path
    req.method = method
    req.headers = headers or {}
    req.query = query
    return req


def test_full_end_to_end_lifecycle_ws_proxy_rbac_and_unload(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Exercise ConfigFlow -> Setup -> Coordinator -> WS -> Signed Proxy -> PTZ -> RBAC -> Unload."""
    from homeassistant.components import frontend, panel_custom
    from homeassistant.config_entries import ConfigEntry
    from homeassistant.core import HomeAssistant

    sim = SimulatedFrigateServer()
    sim_client = sim.make_client()

    panel_mock = AsyncMock()
    remove_mock = MagicMock()
    monkeypatch.setattr(panel_custom, "async_register_panel", panel_mock)
    monkeypatch.setattr(frontend, "async_remove_panel", remove_mock)
    monkeypatch.setattr(
        "custom_components.frigate_station.async_get_clientsession",
        lambda *_a, **_kw: MagicMock(),
    )
    monkeypatch.setattr(
        "custom_components.frigate_station.FrigateApiClient",
        lambda *_a, **_kw: sim_client,
    )
    monkeypatch.setattr(
        "custom_components.frigate_station.config_flow.async_get_clientsession",
        lambda *_a, **_kw: MagicMock(),
    )
    monkeypatch.setattr(
        "custom_components.frigate_station.config_flow.FrigateApiClient",
        lambda *_a, **_kw: sim_client,
    )

    hass = HomeAssistant()
    hass.http.async_register_static_paths = AsyncMock()

    # 1. ConfigFlow validation
    flow = FrigateStationConfigFlow()
    flow.hass = hass
    flow_res = asyncio.run(
        flow.async_step_user(
            {
                CONF_BASE_URL: "http://frigate.example.local:5000",
                CONF_OPERATION_MODE: "ui_bridge",
                CONF_MEDIA_TOKEN_TTL: 180,
                CONF_VERIFY_SSL: False,
            }
        )
    )
    assert flow_res["type"] == "create_entry"

    # 2. Integration Setup + Coordinator first refresh + Panel Registration
    entry = ConfigEntry(
        entry_id="e2e-entry-1",
        data=flow_res["data"],
    )
    assert asyncio.run(async_setup_entry(hass, entry)) is True
    assert DOMAIN in hass.data
    panel_mock.assert_awaited_once()

    # 3. WS config/get -> verify cameras, PTZ, and signed snapshot URLs
    conn_admin = _make_ws_conn("user-1", is_admin=True)
    asyncio.run(ws_config_get(hass, conn_admin, {"id": 1, "type": "frigate_station/config/get"}))
    config_payload = conn_admin.send_result.call_args.args[1]
    assert config_payload["version"] == "0.18.2"
    assert config_payload["operation_mode"] == "ui_bridge"
    cam_names = [c["name"] for c in config_payload["cameras"]]
    assert cam_names == ["cam_front", "cam_carport", "cam_garden", "cam_shed"]
    vorne = config_payload["cameras"][0]
    assert vorne["ptz"]["pan_tilt"] is True
    assert isinstance(vorne["ptz"]["presets"], list)

    # 4. Signed Snapshot Proxy round-trip (same user succeeds, wrong/tampered fails)
    snap_view = FrigateSnapshotView()
    snap_req = _make_http_request(hass, vorne["snapshot_url"])
    snap_res = asyncio.run(snap_view.get(snap_req, "cam_front"))
    assert snap_res.status == 200
    assert snap_res.content_type == "image/jpeg"
    assert snap_res.body.startswith(b"\xff\xd8\xff")

    # Tampered signature -> 403
    bad_req = _make_http_request(hass, vorne["snapshot_url"] + "tamper")
    bad_res = asyncio.run(snap_view.get(bad_req, "cam_front"))
    assert bad_res.status == 403

    # Unknown camera with valid path-level sig -> 404 (camera allowlist)
    runtime = hass.data[DOMAIN]["e2e-entry-1"]
    rogue_url = runtime.signer.build_signed_url(
        "/api/frigate_station/media/snapshot/roguecam/latest.jpg",
        "user-1",
        120,
    )
    rogue_req = _make_http_request(hass, rogue_url)
    rogue_res = asyncio.run(snap_view.get(rogue_req, "roguecam"))
    assert rogue_res.status == 404

    # 5. WS events/list with sub_labels filter + Event Clip Proxy round-trip
    conn_admin.send_result.reset_mock()
    asyncio.run(
        ws_events_list(
            hass,
            conn_admin,
            {"id": 2, "type": "frigate_station/events/list", "sub_labels": ["Alice"]},
        )
    )
    events_payload = conn_admin.send_result.call_args.args[1]["events"]
    assert len(events_payload) == 1
    ev_alice = events_payload[0]
    assert ev_alice["id"] == "ev-alice"
    assert ev_alice["sub_label"] == "Alice"

    media_view = FrigateEventMediaView()
    clip_req = _make_http_request(hass, ev_alice["clip_url"])
    clip_res = asyncio.run(media_view.get(clip_req, "ev-alice", "clip.mp4"))
    assert clip_res.status == 200
    assert clip_res.content_type == "video/mp4"

    # 6. WS recordings/segments + PTZ command + retain + mark_reviewed
    conn_admin.send_result.reset_mock()
    asyncio.run(
        ws_recordings_segments(
            hass,
            conn_admin,
            {
                "id": 3,
                "type": "frigate_station/recordings/segments",
                "camera": "cam_front",
                "after": 1765287000,
                "before": 1765287600,
            },
        )
    )
    assert len(conn_admin.send_result.call_args.args[1]["segments"]) == 1

    conn_admin.send_result.reset_mock()
    asyncio.run(
        ws_ptz_command(
            hass,
            conn_admin,
            {
                "id": 4,
                "type": "frigate_station/ptz/command",
                "camera": "cam_front",
                "action": "preset",
                "preset": "Einfahrt",
            },
        )
    )
    assert sim.ptz_commands[-1][0] == "cam_front"
    assert sim.ptz_commands[-1][1] == "preset"

    asyncio.run(
        ws_events_retain(
            hass,
            conn_admin,
            {"id": 5, "type": "frigate_station/events/retain", "event_id": "ev-alice", "retain": True},
        )
    )
    assert "ev-alice" in sim.retained_events

    asyncio.run(
        ws_reviews_mark_reviewed(
            hass,
            conn_admin,
            {"id": 6, "type": "frigate_station/reviews/mark_reviewed", "review_ids": ["rev-1"], "reviewed": True},
        )
    )
    assert "rev-1" in sim.reviewed_ids

    # 7. WS system/stats -> Frigate Host storage telemetry present
    conn_admin.send_result.reset_mock()
    asyncio.run(ws_system_stats(hass, conn_admin, {"id": 7, "type": "frigate_station/system/stats"}))
    stats_payload = conn_admin.send_result.call_args.args[1]
    assert stats_payload["storage"]["/media/frigate/recordings"]["used"] == 60686

    # 8. RBAC: non-admin cannot delete events; admin can
    conn_guest = _make_ws_conn("user-guest", is_admin=False)
    asyncio.run(
        ws_events_delete(
            hass,
            conn_guest,
            {"id": 8, "type": "frigate_station/events/delete", "event_id": "ev-alice"},
        )
    )
    conn_guest.send_error.assert_called_once()
    assert conn_guest.send_error.call_args.args[1] == "unauthorized"
    assert "ev-alice" not in sim.deleted_events

    asyncio.run(
        ws_events_delete(
            hass,
            conn_admin,
            {"id": 9, "type": "frigate_station/events/delete", "event_id": "ev-alice"},
        )
    )
    assert "ev-alice" in sim.deleted_events

    # 9. Clean unload
    assert asyncio.run(async_unload_entry(hass, entry)) is True
    remove_mock.assert_called_once_with(hass, PANEL_URL_PATH)
    assert entry.entry_id not in hass.data[DOMAIN]


def test_frontend_production_bundle_integrity() -> None:
    """Verify built frontend ES module exists, registers custom elements, and has no unsafe sinks."""
    bundle_path = (
        _REPO_ROOT
        / "custom_components"
        / "frigate_station"
        / "frontend"
        / "dist"
        / "frigate-station-panel.js"
    )
    assert bundle_path.is_file(), f"Missing production bundle at {bundle_path}"
    content = bundle_path.read_text(encoding="utf-8")
    assert len(content) > 10_000
    for tag in ("frigate-station-panel", "fs-camera-card", "fs-events-card"):
        assert tag in content, f"Expected custom element {tag} in bundle"
    assert "https://cdn." not in content
    assert "eval(" not in content


def test_proxy_views_sanitize_upstream_502_errors() -> None:
    """Verify proxy views do not leak raw upstream error details in HTTP 502 responses."""
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station.api import FrigateApiError
    from custom_components.frigate_station.models import parse_config_summary
    from custom_components.frigate_station.signing import MediaTokenSigner

    hass = HomeAssistant()
    signer = MediaTokenSigner(b"secret-key-for-502-test-32bytes!")
    client = MagicMock(spec=FrigateApiClient)
    client.async_fetch_media = AsyncMock(
        side_effect=FrigateApiError("Connection refused to http://frigate.example.local:5000/internal-stack")
    )

    from contextlib import asynccontextmanager

    @asynccontextmanager
    async def _failing_stream(*_args: Any, **_kwargs: Any):
        raise FrigateApiError("Connection refused to http://frigate.example.local:5000/internal-stack")
        yield  # pragma: no cover

    client.async_open_media_stream = _failing_stream
    runtime = types.SimpleNamespace(
        client=client,
        signer=signer,
        coordinator=types.SimpleNamespace(
            data=types.SimpleNamespace(
                allowed_cameras={"cam_front"},
                config=parse_config_summary({"cameras": {"cam_front": {"enabled": True}}}),
            )
        ),
    )
    hass.data[DOMAIN] = {"entry-502": runtime}

    snap_url = signer.build_signed_url("/api/frigate_station/media/snapshot/cam_front/latest.jpg", "user-1")
    snap_resp = asyncio.run(FrigateSnapshotView().get(_make_http_request(hass, snap_url), "cam_front"))
    assert snap_resp.status == 502
    assert snap_resp.text == "Upstream Frigate media error"
    assert "198.51.100.209" not in (snap_resp.text or "")

    media_url = signer.build_signed_url("/api/frigate_station/media/event/ev-1/clip.mp4", "user-1")
    media_resp = asyncio.run(FrigateEventMediaView().get(_make_http_request(hass, media_url), "ev-1", "clip.mp4"))
    assert media_resp.status == 502
    assert media_resp.text == "Upstream Frigate media error"
    assert "198.51.100.209" not in (media_resp.text or "")


def test_ws_endpoints_fail_closed_without_user() -> None:
    """Verify ws_config_get and ws_events_list fail closed when connection.user is missing."""
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station.models import parse_config_summary
    from custom_components.frigate_station.signing import MediaTokenSigner

    hass = HomeAssistant()
    signer = MediaTokenSigner(b"secret-key-for-ws-test-32-bytes!")
    client = MagicMock(spec=FrigateApiClient)
    client.async_get_events = AsyncMock(return_value=[])
    runtime = types.SimpleNamespace(
        client=client,
        signer=signer,
        media_token_ttl=120,
        operation_mode="ui_bridge",
        coordinator=types.SimpleNamespace(
            data=types.SimpleNamespace(
                allowed_cameras={"cam_front"},
                config=parse_config_summary({"cameras": {"cam_front": {"enabled": True}}}),
            )
        ),
    )
    hass.data[DOMAIN] = {"entry-ws": runtime}

    for conn in (
        types.SimpleNamespace(user=None, send_result=MagicMock(), send_error=MagicMock()),
        types.SimpleNamespace(user=types.SimpleNamespace(id=None), send_result=MagicMock(), send_error=MagicMock()),
    ):
        asyncio.run(ws_config_get(hass, conn, {"id": 10, "type": "frigate_station/config/get"}))
        conn.send_result.assert_not_called()
        conn.send_error.assert_called_once_with(10, "unauthorized", "Authentication required")

        conn.send_error.reset_mock()
        asyncio.run(ws_events_list(hass, conn, {"id": 11, "type": "frigate_station/events/list"}))
        conn.send_result.assert_not_called()
        conn.send_error.assert_called_once_with(11, "unauthorized", "Authentication required")
        client.async_get_events.assert_not_called()


def test_sub_labels_rejects_control_chars_and_oversized_values() -> None:
    """Verify sub_labels rejects control characters, commas, and >128 char strings while allowing valid labels."""
    from custom_components.frigate_station.api import FrigateValidationError

    client = FrigateApiClient(MagicMock(), "http://frigate.example.local:5000")
    captured_params: list[dict[str, Any]] = []

    async def _fake_request(method: str, path: str, *, params: dict[str, Any] | None = None, **_kw: Any) -> Any:
        captured_params.append(params or {})
        return []

    client._request = AsyncMock(side_effect=_fake_request)  # type: ignore[method-assign]

    asyncio.run(client.async_get_events(sub_labels=["Alice", "B-AB 1234"]))
    assert captured_params[-1]["sub_labels"] == "Alice,B-AB 1234"

    for bad_value in ("Alice\r\ninjected", "Alice\x00null", "a,b", "x" * 129, "   ", 123):
        with pytest.raises(FrigateValidationError):
            asyncio.run(client.async_get_events(sub_labels=[bad_value]))  # type: ignore[list-item]


def test_ratified_defaults_and_disk_protection_policy() -> None:
    """Verify ratified defaults (HTTP 192.0.2.209:5000, ui_bridge, 5% free, 30d) & policy evaluation."""
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station.const import (
        CONF_EXPORT_RETENTION_DAYS,
        CONF_MIN_FREE_DISK_PERCENT,
        DEFAULT_BASE_URL,
        DEFAULT_EXPORT_RETENTION_DAYS,
        DEFAULT_MIN_FREE_DISK_PERCENT,
        DEFAULT_OPERATION_MODE,
        MODE_UI_BRIDGE,
    )
    from custom_components.frigate_station.models import FrigateStats, parse_config_summary
    from custom_components.frigate_station.signing import MediaTokenSigner

    assert DEFAULT_BASE_URL == "http://frigate.local:5000"
    assert DEFAULT_OPERATION_MODE == MODE_UI_BRIDGE
    assert DEFAULT_MIN_FREE_DISK_PERCENT == 5.0
    assert DEFAULT_EXPORT_RETENTION_DAYS == 30

    flow = FrigateStationConfigFlow()
    res = asyncio.run(
        flow.async_step_user(
            {
                CONF_BASE_URL: DEFAULT_BASE_URL,
            }
        )
    )
    # Without a real mocked client call, check defaults via stats policy & ws_api directly
    assert "type" in res

    stats_ok = FrigateStats(
        storage={"/media/frigate/recordings": {"total": 1000.0, "used": 926.0, "free": 74.0}}
    )
    policy_ok = stats_ok.evaluate_disk_policy(5.0, 30)
    assert policy_ok["exports_blocked"] is False
    assert policy_ok["min_free_percent_observed"] == 7.4
    assert policy_ok["export_retention_days"] == 30

    stats_blocked = FrigateStats(
        storage={"/media/frigate/recordings": {"total": 1000.0, "used": 960.0, "free": 40.0}}
    )
    policy_blocked = stats_blocked.evaluate_disk_policy(5.0, 30)
    assert policy_blocked["exports_blocked"] is True
    assert policy_blocked["min_free_percent_observed"] == 4.0
    assert policy_blocked["critical_mount"] == "/media/frigate/recordings"

    hass = HomeAssistant()
    signer = MediaTokenSigner(b"secret-key-for-policy-test-32-by")
    runtime = types.SimpleNamespace(
        client=MagicMock(spec=FrigateApiClient),
        signer=signer,
        media_token_ttl=180,
        operation_mode=MODE_UI_BRIDGE,
        min_free_disk_percent=5.0,
        export_retention_days=30,
        coordinator=types.SimpleNamespace(
            data=types.SimpleNamespace(
                allowed_cameras={"cam_front"},
                config=parse_config_summary({"cameras": {"cam_front": {"enabled": True}}}),
                stats=stats_blocked,
            )
        ),
    )
    hass.data[DOMAIN] = {"entry-policy": runtime}
    conn = types.SimpleNamespace(
        user=types.SimpleNamespace(id="user-1", is_admin=True),
        results=[],
        errors=[],
        send_result=lambda mid, payload: conn.results.append((mid, payload)),
        send_error=lambda mid, code, msg: conn.errors.append((mid, code, msg)),
    )

    asyncio.run(ws_config_get(hass, conn, {"id": 21, "type": "frigate_station/config/get"}))
    assert conn.results[-1][1]["disk_policy"] == {
        CONF_MIN_FREE_DISK_PERCENT: 5.0,
        CONF_EXPORT_RETENTION_DAYS: 30,
    }

    asyncio.run(ws_system_stats(hass, conn, {"id": 22, "type": "frigate_station/system/stats"}))
    assert conn.results[-1][1]["disk_policy"]["exports_blocked"] is True
    assert conn.results[-1][1]["disk_policy"]["export_retention_days"] == 30


def test_e2e_range_streaming_and_export_download_proxy() -> None:
    """E2E: WS exports/list -> signed download_url -> 206 Range streaming + security checks."""
    from contextlib import asynccontextmanager

    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import (
        FrigateApiClient,
        UpstreamMediaStream,
    )
    from custom_components.frigate_station.coordinator import FrigateStationData
    from custom_components.frigate_station.models import parse_config_summary, parse_export
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.views import (
        FrigateEventMediaView,
        FrigateExportDownloadView,
    )
    from custom_components.frigate_station.ws_api import ws_exports_list

    hass = HomeAssistant()
    signer = MediaTokenSigner(b"e2e-range-export-secret-32-bytes")
    exports_list = [
        parse_export(
            {
                "id": "exp-e2e-1",
                "camera": "cam_front",
                "name": "Tor-Export",
                "video_path": "/media/frigate/exports/tor_export.mp4",
                "in_progress": False,
                "date": 1765287400.0,
            }
        ),
        parse_export(
            {
                "id": "exp-e2e-traversal",
                "camera": "cam_front",
                "name": "Bad-Path",
                "video_path": "/etc/passwd",
                "in_progress": False,
            }
        ),
    ]

    class _StreamFakeResp:
        def __init__(self, chunks: list[bytes]) -> None:
            self._chunks = chunks
            self.read_calls = 0

        async def read(self) -> bytes:
            self.read_calls += 1
            raise AssertionError("Full RAM buffering (.read()) must not be used for Range streaming")

        @property
        def content(self) -> Any:
            chunks = self._chunks

            class _Content:
                async def iter_chunked(self, _size: int):
                    for chunk in chunks:
                        yield chunk

            return _Content()

    stream_calls: list[tuple[str, str, str | None]] = []
    last_resp_holder: list[_StreamFakeResp] = []

    @asynccontextmanager
    async def _open_media_stream(
        path: str,
        *,
        method: str = "GET",
        params: dict[str, Any] | None = None,
        range_header: str | None = None,
    ):
        stream_calls.append((method, path, range_header))
        if range_header == "bytes=9999-10000":
            resp = _StreamFakeResp([])
            last_resp_holder.append(resp)
            yield UpstreamMediaStream(
                status=416,
                headers={"Content-Range": "bytes */100"},
                content_type="video/mp4",
                _response=resp,
            )
            return

        chunks = [] if method == "HEAD" else [b"\x00\x00\x00\x18ftyp", b"mp42DATA"]
        resp = _StreamFakeResp(chunks)
        last_resp_holder.append(resp)
        if range_header:
            yield UpstreamMediaStream(
                status=206,
                headers={
                    "Content-Type": "video/mp4",
                    "Accept-Ranges": "bytes",
                    "Content-Length": "16",
                    "Content-Range": "bytes 0-15/100",
                },
                content_type="video/mp4",
                _response=resp,
            )
        else:
            yield UpstreamMediaStream(
                status=200,
                headers={
                    "Content-Type": "video/mp4",
                    "Accept-Ranges": "bytes",
                    "Content-Length": "100",
                },
                content_type="video/mp4",
                _response=resp,
            )

    client = MagicMock(spec=FrigateApiClient)
    client.async_get_exports = AsyncMock(return_value=exports_list)
    client.async_resolve_export = AsyncMock(
        side_effect=lambda eid: next((e for e in exports_list if e.export_id == eid), None)
    )
    client.async_open_media_stream = _open_media_stream

    cfg = parse_config_summary({"version": "0.18.2", "cameras": {"cam_front": {"enabled": True}}})
    runtime = FrigateStationRuntime(
        client=client,
        coordinator=types.SimpleNamespace(data=FrigateStationData(config=cfg)),
        signer=signer,
        operation_mode="ui_bridge",
        media_token_ttl=180,
    )
    hass.data[DOMAIN] = {"entry-range-e2e": runtime}

    # 1. WS exports/list -> signed download_url
    conn = _make_ws_conn("user-1", is_admin=False)
    asyncio.run(ws_exports_list(hass, conn, {"id": 100, "type": "frigate_station/exports/list"}))
    exports_payload = conn.send_result.call_args.args[1]["exports"]
    assert len(exports_payload) == 2
    dl_url = exports_payload[0]["download_url"]
    assert "/api/frigate_station/media/exports/exp-e2e-1" in dl_url

    # 2. Export Download Proxy with Range -> 206 Partial Content (no full RAM read)
    exp_view = FrigateExportDownloadView()
    exp_req = _make_http_request(hass, dl_url, headers={"Range": "bytes=0-15"})
    exp_res = asyncio.run(exp_view.get(exp_req, "exp-e2e-1"))
    assert exp_res.status == 206
    assert exp_res.headers["Accept-Ranges"] == "bytes"
    assert exp_res.headers["Content-Range"] == "bytes 0-15/100"
    assert exp_res.headers["X-Content-Type-Options"] == "nosniff"
    assert "attachment" in exp_res.headers.get("Content-Disposition", "")
    assert b"".join(exp_res.written_chunks) == b"\x00\x00\x00\x18ftypmp42DATA"
    assert last_resp_holder[-1].read_calls == 0

    # 3. Export security: tampered sig -> 403, unsafe/unknown export_id -> 404, bad range -> 400/416
    tampered_req = _make_http_request(hass, dl_url + "x")
    assert asyncio.run(exp_view.get(tampered_req, "exp-e2e-1")).status == 403

    traversal_url = signer.build_signed_url("/api/frigate_station/media/exports/exp-e2e-traversal", "user-1")
    assert asyncio.run(exp_view.get(_make_http_request(hass, traversal_url), "exp-e2e-traversal")).status == 502

    missing_url = signer.build_signed_url("/api/frigate_station/media/exports/exp-does-not-exist", "user-1")
    assert asyncio.run(exp_view.get(_make_http_request(hass, missing_url), "exp-does-not-exist")).status == 404

    dotdot_url = signer.build_signed_url("/api/frigate_station/media/exports/..%2Fetc", "user-1")
    assert asyncio.run(exp_view.get(_make_http_request(hass, dotdot_url), "../etc")).status in (400, 404)

    bad_range_req = _make_http_request(hass, dl_url, headers={"Range": "bytes=0-1,2-3"})
    assert asyncio.run(exp_view.get(bad_range_req, "exp-e2e-1")).status == 400

    oob_range_req = _make_http_request(hass, dl_url, headers={"Range": "bytes=9999-10000"})
    assert asyncio.run(exp_view.get(oob_range_req, "exp-e2e-1")).status == 416

    # 4. Clip Range 206 & HEAD 200
    ev_view = FrigateEventMediaView()
    clip_url = signer.build_signed_url("/api/frigate_station/media/event/ev-alice/clip.mp4", "user-1")
    clip_206 = asyncio.run(ev_view.get(_make_http_request(hass, clip_url, headers={"Range": "bytes=0-15"}), "ev-alice", "clip.mp4"))
    assert clip_206.status == 206
    assert clip_206.headers["Content-Range"] == "bytes 0-15/100"
    assert b"".join(clip_206.written_chunks) == b"\x00\x00\x00\x18ftypmp42DATA"

    clip_head = asyncio.run(ev_view.head(_make_http_request(hass, clip_url, method="HEAD"), "ev-alice", "clip.mp4"))
    assert clip_head.status == 200
    assert clip_head.written_chunks == []


def test_e2e_vod_hls_proxy_signing_and_security() -> None:
    """E2E: WS vod/url -> FrigateVodProxyView (master.m3u8, index.m3u8 rewrite, 206 segment, 403/404)."""
    from contextlib import asynccontextmanager

    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import FrigateApiClient, UpstreamMediaStream
    from custom_components.frigate_station.coordinator import FrigateStationData
    from custom_components.frigate_station.models import parse_config_summary
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.views import FrigateVodProxyView
    from custom_components.frigate_station.ws_api import ws_vod_url

    hass = HomeAssistant()
    signer = MediaTokenSigner(b"e2e-vod-hls-secret-key-32-bytes!")

    master_m3u8 = "#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=2000000\nindex-001.m3u8\n"
    index_m3u8 = "#EXTM3U\n#EXT-X-MAP:URI=\"init.mp4\"\n#EXTINF:6.0,\nseg-001.ts\n#EXT-X-ENDLIST\n"

    async def _fetch_text(path: str, *, max_bytes: int = 2_097_152) -> tuple[str, str]:
        if path.endswith("master.m3u8"):
            return (master_m3u8, "application/vnd.apple.mpegurl")
        if path.endswith("index-001.m3u8"):
            return (index_m3u8, "application/vnd.apple.mpegurl")
        raise AssertionError(f"Unexpected VOD text path: {path}")

    @asynccontextmanager
    async def _open_media_stream(
        path: str,
        *,
        method: str = "GET",
        params: dict[str, Any] | None = None,
        range_header: str | None = None,
    ):
        payload = b"TS_SEGMENT_BYTES"
        resp = types.SimpleNamespace(
            content=types.SimpleNamespace(
                iter_chunked=lambda _sz: _async_single_chunk(payload if method != "HEAD" else b"")
            )
        )
        yield UpstreamMediaStream(
            status=206 if range_header else 200,
            headers={
                "Content-Type": "video/mp2t",
                "Accept-Ranges": "bytes",
                "Content-Length": str(len(payload)),
                **({"Content-Range": f"bytes 0-{len(payload) - 1}/{len(payload)}"} if range_header else {}),
            },
            content_type="video/mp2t",
            _response=resp,
        )

    async def _async_single_chunk(data: bytes):
        if data:
            yield data

    client = MagicMock(spec=FrigateApiClient)
    client.async_fetch_text_bounded = AsyncMock(side_effect=_fetch_text)
    client.async_open_media_stream = _open_media_stream

    cfg = parse_config_summary({"version": "0.18.2", "cameras": {"cam_front": {"enabled": True}}})
    runtime = FrigateStationRuntime(
        client=client,
        coordinator=types.SimpleNamespace(data=FrigateStationData(config=cfg)),
        signer=signer,
        operation_mode="ui_bridge",
        media_token_ttl=180,
    )
    hass.data[DOMAIN] = {"entry-vod-e2e": runtime}

    # 1. WS vod/url -> signed master_url & index_url
    conn = _make_ws_conn("user-1", is_admin=False)
    asyncio.run(
        ws_vod_url(
            hass,
            conn,
            {
                "id": 200,
                "type": "frigate_station/vod/url",
                "camera": "cam_front",
                "start": 1765287000,
                "end": 1765287600,
            },
        )
    )
    vod_res = conn.send_result.call_args.args[1]
    master_url = vod_res["master_url"]
    assert "/api/frigate_station/vod/cam_front/1765287000/1765287600/master.m3u8" in master_url

    # 2. Fetch master.m3u8 -> rewritten index-001.m3u8 URL has valid HMAC query
    vod_view = FrigateVodProxyView()
    master_resp = asyncio.run(
        vod_view.get(_make_http_request(hass, master_url), "cam_front", "1765287000", "1765287600", "master.m3u8")
    )
    assert master_resp.status == 200
    assert "index-001.m3u8?uid=user-1&exp=" in master_resp.text
    rewritten_index_line = [ln for ln in master_resp.text.splitlines() if "index-001.m3u8" in ln][0]
    rewritten_index_url = (
        rewritten_index_line
        if rewritten_index_line.startswith("/")
        else f"/api/frigate_station/vod/cam_front/1765287000/1765287600/{rewritten_index_line}"
    )

    # 3. Fetch rewritten index-001.m3u8 -> init.mp4 and seg-001.ts rewritten with HMAC
    index_resp = asyncio.run(
        vod_view.get(
            _make_http_request(hass, rewritten_index_url),
            "cam_front",
            "1765287000",
            "1765287600",
            "index-001.m3u8",
        )
    )
    assert index_resp.status == 200
    assert "init.mp4?uid=user-1&exp=" in index_resp.text
    assert "seg-001.ts?uid=user-1&exp=" in index_resp.text
    rewritten_seg_line = [ln for ln in index_resp.text.splitlines() if "seg-001.ts" in ln][0]
    rewritten_seg_url = (
        rewritten_seg_line
        if rewritten_seg_line.startswith("/")
        else f"/api/frigate_station/vod/cam_front/1765287000/1765287600/{rewritten_seg_line}"
    )

    # 4. Fetch rewritten segment with Range -> 206 Partial Content
    seg_resp = asyncio.run(
        vod_view.get(
            _make_http_request(hass, rewritten_seg_url, headers={"Range": "bytes=0-15"}),
            "cam_front",
            "1765287000",
            "1765287600",
            "seg-001.ts",
        )
    )
    assert seg_resp.status == 206
    assert b"".join(seg_resp.written_chunks) == b"TS_SEGMENT_BYTES"

    # 5. Security: expired/invalid sig -> 403, unknown camera -> 404, traversal -> 404
    expired_url = "/api/frigate_station/vod/cam_front/1765287000/1765287600/master.m3u8?uid=user-1&exp=1&sig=" + ("0" * 64)
    assert asyncio.run(
        vod_view.get(_make_http_request(hass, expired_url), "cam_front", "1765287000", "1765287600", "master.m3u8")
    ).status == 403

    rogue_cam_url = signer.build_signed_url(
        "/api/frigate_station/vod/roguecam/1765287000/1765287600/master.m3u8",
        "user-1",
    )
    assert asyncio.run(
        vod_view.get(_make_http_request(hass, rogue_cam_url), "roguecam", "1765287000", "1765287600", "master.m3u8")
    ).status == 404

    trav_url = signer.build_signed_url(
        "/api/frigate_station/vod/cam_front/1765287000/1765287600/../secret.ts",
        "user-1",
    )
    assert asyncio.run(
        vod_view.get(_make_http_request(hass, trav_url), "cam_front", "1765287000", "1765287600", "../secret.ts")
    ).status == 404


def test_e2e_go2rtc_webrtc_mse_and_ws_api(monkeypatch: pytest.MonkeyPatch) -> None:
    """E2E: WS stream/urls & webrtc_offer -> HTTP WebRTC view + WS WebRTC/MSE bidirectional relay."""
    from contextlib import asynccontextmanager

    import aiohttp
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import FrigateApiClient
    from custom_components.frigate_station.coordinator import FrigateStationData
    from custom_components.frigate_station.models import parse_config_summary
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.views import (
        FrigateGo2RtcMseWsView,
        FrigateGo2RtcWebRtcView,
        FrigateGo2RtcWebRtcWsView,
    )
    from custom_components.frigate_station.ws_api import ws_stream_urls, ws_stream_webrtc_offer

    hass = HomeAssistant()
    signer = MediaTokenSigner(b"e2e-go2rtc-secret-key-32-bytes!!")
    cfg = parse_config_summary(
        {
            "version": "0.18.2",
            "cameras": {"cam_front": {"enabled": True}},
            "go2rtc": {"streams": {"cam_front": {}, "cam_front_sub": {}}},
        },
        version="0.18.2",
    )

    class _FakeWsStream:
        def __init__(self, incoming: asyncio.Queue[Any]) -> None:
            self._incoming = incoming
            self.closed = False
            self.sent_text: list[str] = []
            self.sent_bytes: list[bytes] = []

        async def send_str(self, data: str) -> None:
            self.sent_text.append(data)

        async def send_bytes(self, data: bytes) -> None:
            self.sent_bytes.append(bytes(data))

        async def close(self) -> None:
            self.closed = True

        def __aiter__(self) -> _FakeWsStream:
            return self

        async def __anext__(self) -> Any:
            item = await self._incoming.get()
            if item is None:
                raise StopAsyncIteration
            return item

    upstream_in: asyncio.Queue[Any] = asyncio.Queue()
    upstream_ws = _FakeWsStream(upstream_in)

    @asynccontextmanager
    async def _open_go2rtc_ws(mode: str, stream: str):
        yield upstream_ws

    client = MagicMock(spec=FrigateApiClient)
    client.async_go2rtc_webrtc_offer = AsyncMock(
        return_value=(b"v=0\r\no=- 1 1 IN IP4 127.0.0.1\r\ns=go2rtc\r\n", "application/sdp", 200)
    )
    client.async_open_go2rtc_ws = _open_go2rtc_ws

    runtime = FrigateStationRuntime(
        client=client,
        coordinator=types.SimpleNamespace(data=FrigateStationData(config=cfg)),
        signer=signer,
        operation_mode="ui_bridge",
        media_token_ttl=180,
    )
    hass.data[DOMAIN] = {"entry-go2rtc-e2e": runtime}

    # 1. WS stream/urls & stream/webrtc_offer
    conn = _make_ws_conn("user-1", is_admin=False)
    asyncio.run(ws_stream_urls(hass, conn, {"id": 300, "type": "frigate_station/stream/urls", "stream": "cam_front_sub"}))
    urls_payload = conn.send_result.call_args.args[1]
    assert urls_payload["webrtc_http_url"] == "/api/frigate_station/webrtc/cam_front_sub"
    assert "/api/frigate_station/webrtc/cam_front_sub/ws?" in urls_payload["webrtc_ws_url"]
    assert "/api/frigate_station/mse/cam_front_sub/ws?" in urls_payload["mse_ws_url"]

    conn.send_result.reset_mock()
    asyncio.run(
        ws_stream_webrtc_offer(
            hass,
            conn,
            {
                "id": 301,
                "type": "frigate_station/stream/webrtc_offer",
                "stream": "cam_front_sub",
                "sdp": "v=0\r\no=- 0 0 IN IP4 127.0.0.1\r\n",
            },
        )
    )
    offer_res = conn.send_result.call_args.args[1]
    assert offer_res["sdp"].startswith("v=0")

    # 2. HTTP WebRTC signaling view -> 200 + Cache-Control: no-store, unknown stream -> 404
    webrtc_view = FrigateGo2RtcWebRtcView()
    sdp_offer = b"v=0\r\no=- 0 0 IN IP4 127.0.0.1\r\n"

    async def _read_offer() -> bytes:
        return sdp_offer

    async def _iter_offer_chunks(_size: int = 8192):
        yield sdp_offer

    http_req = types.SimpleNamespace(
        app={"hass": hass},
        headers={"Content-Type": "application/sdp", "Content-Length": str(len(sdp_offer))},
        content=types.SimpleNamespace(
            read=AsyncMock(side_effect=[sdp_offer, b""]),
            iter_chunked=_iter_offer_chunks,
        ),
        read=_read_offer,
    )
    http_resp = asyncio.run(webrtc_view.post(http_req, "cam_front_sub"))
    assert http_resp.status == 200
    assert http_resp.headers["Cache-Control"] == "no-store"
    assert http_resp.body.startswith(b"v=0")

    rogue_resp = asyncio.run(webrtc_view.post(http_req, "rogue_stream"))
    assert rogue_resp.status == 404

    # 3. WebSocket MSE & WebRTC relay views -> bidirectional TEXT/BINARY + 403/404 security
    client_in: asyncio.Queue[Any] = asyncio.Queue()
    client_ws = _FakeWsStream(client_in)
    client_ws.prepare = AsyncMock()
    monkeypatch.setattr(aiohttp.web, "WebSocketResponse", lambda **_kw: client_ws)

    async def _run_mse_ws() -> Any:
        await client_in.put(types.SimpleNamespace(type=aiohttp.WSMsgType.TEXT, data='{"type":"mse"}'))
        await upstream_in.put(types.SimpleNamespace(type=aiohttp.WSMsgType.BINARY, data=b"\x00\x00\x00\x1cftypmp42"))
        await client_in.put(types.SimpleNamespace(type=aiohttp.WSMsgType.CLOSE, data=None))
        req = _make_http_request(hass, urls_payload["mse_ws_url"])
        return await FrigateGo2RtcMseWsView().get(req, "cam_front_sub")

    ws_res = asyncio.run(_run_mse_ws())
    assert ws_res is client_ws
    assert upstream_ws.sent_text == ['{"type":"mse"}']
    assert client_ws.sent_bytes == [b"\x00\x00\x00\x1cftypmp42"]
    assert upstream_ws.closed is True

    # Tampered signature -> 403 before WS upgrade
    bad_ws_req = _make_http_request(hass, urls_payload["webrtc_ws_url"] + "bad")
    assert asyncio.run(FrigateGo2RtcWebRtcWsView().get(bad_ws_req, "cam_front_sub")).status == 403

    # Unknown stream -> 404 before WS upgrade
    unknown_ws_url = signer.build_signed_url("/api/frigate_station/mse/unknown_cam/ws", "user-1")
    assert asyncio.run(FrigateGo2RtcMseWsView().get(_make_http_request(hass, unknown_ws_url), "unknown_cam")).status == 404


def test_e2e_exports_disk_policy_rbac_semantic_search_and_birdseye() -> None:
    """E2E: exports/create (5% fail-closed), exports/delete (RBAC), search/semantic (HMAC), birdseye."""
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import FrigateApiClient, FrigateConnectionError
    from custom_components.frigate_station.const import DOMAIN
    from custom_components.frigate_station.coordinator import (
        FrigateStationCoordinator,
        FrigateStationData,
    )
    from custom_components.frigate_station.models import (
        FrigateSearchResult,
        parse_config_summary,
        parse_event,
        parse_stats,
    )
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.views import FrigateEventMediaView
    from custom_components.frigate_station.ws_api import (
        ws_birdseye,
        ws_exports_create,
        ws_exports_delete,
        ws_search_semantic,
    )

    hass = HomeAssistant()
    signer = MediaTokenSigner(b"e2e-advanced-policy-secret-32byte!")
    cfg = parse_config_summary(
        {
            "version": "0.18.2",
            "cameras": {"cam_front": {"enabled": True}},
            "birdseye": {
                "enabled": True,
                "mode": "objects",
                "restream": True,
                "width": 1280,
                "height": 720,
            },
            "go2rtc": {
                "streams": {
                    "cam_front_sub": ["rtsp://127.0.0.1/sub"],
                    "birdseye": ["exec:ffmpeg"],
                }
            },
        },
        version="0.18.2",
    )
    client = MagicMock(spec=FrigateApiClient)
    coord = FrigateStationCoordinator(hass, client)
    coord.async_set_updated_data(FrigateStationData(config=cfg))
    hass.data[DOMAIN] = {
        "entry-e2e": FrigateStationRuntime(
            client=client,
            coordinator=coord,
            signer=signer,
            operation_mode="ui_bridge",
            media_token_ttl=180,
            min_free_disk_percent=5.0,
            export_retention_days=30,
        )
    }

    user_conn = MagicMock()
    user_conn.user = types.SimpleNamespace(id="user-alice", is_admin=False)
    user_conn.send_result = MagicMock()
    user_conn.send_error = MagicMock()

    admin_conn = MagicMock()
    admin_conn.user = types.SimpleNamespace(id="user-1", is_admin=True)
    admin_conn.send_result = MagicMock()
    admin_conn.send_error = MagicMock()

    # 1. exports/create: fail-closed on stats error, <5% free, and success at >=5%
    client.async_get_stats = AsyncMock(side_effect=FrigateConnectionError("offline"))
    asyncio.run(
        ws_exports_create(
            hass,
            user_conn,
            {
                "id": 1,
                "type": "frigate_station/exports/create",
                "camera": "cam_front",
                "start_time": 1700000000,
                "end_time": 1700000120,
            },
        )
    )
    assert user_conn.send_error.call_args.args[1] == "storage_unavailable"

    client.async_get_stats = AsyncMock(
        return_value=parse_stats(
            {"service": {"storage": {"/media/frigate/exports": {"total": 1000, "free": 49}}}}
        )
    )
    asyncio.run(
        ws_exports_create(
            hass,
            user_conn,
            {
                "id": 2,
                "type": "frigate_station/exports/create",
                "camera": "cam_front",
                "start_time": 1700000000,
                "end_time": 1700000120,
            },
        )
    )
    assert user_conn.send_error.call_args.args[1] == "disk_space_low"

    client.async_get_stats = AsyncMock(
        return_value=parse_stats(
            {"service": {"storage": {"/media/frigate/exports": {"total": 1000, "free": 55}}}}
        )
    )
    client.async_create_export = AsyncMock(
        return_value={"success": True, "export_id": "exp-e2e-1", "status": "in_progress", "message": "Started"}
    )
    asyncio.run(
        ws_exports_create(
            hass,
            user_conn,
            {
                "id": 3,
                "type": "frigate_station/exports/create",
                "camera": "cam_front",
                "start_time": 1700000000,
                "end_time": 1700000120,
                "name": "Gate clip",
            },
        )
    )
    create_res = user_conn.send_result.call_args.args[1]
    assert create_res["export_id"] == "exp-e2e-1"
    assert create_res["disk_policy"]["exports_blocked"] is False

    # 2. exports/delete: non-admin denied, admin succeeds
    asyncio.run(
        ws_exports_delete(
            hass,
            user_conn,
            {"id": 4, "type": "frigate_station/exports/delete", "export_id": "exp-e2e-1"},
        )
    )
    assert user_conn.send_error.call_args.args[1] == "unauthorized"

    client.async_delete_exports = AsyncMock(return_value=["exp-e2e-1"])
    asyncio.run(
        ws_exports_delete(
            hass,
            admin_conn,
            {"id": 5, "type": "frigate_station/exports/delete", "export_id": "exp-e2e-1"},
        )
    )
    assert admin_conn.send_result.call_args.args[1] == {"deleted_ids": ["exp-e2e-1"], "deleted": True}

    # 3. search/semantic: returns per-user HMAC-signed URLs accepted by HTTP proxy view
    client.async_search_events = AsyncMock(
        return_value=[
            FrigateSearchResult(
                event=parse_event(
                    {
                        "id": "evt-sem-1",
                        "camera": "cam_front",
                        "label": "person",
                        "has_snapshot": True,
                        "has_clip": True,
                    }
                ),
                search_distance=0.14,
                search_source="thumbnail",
            )
        ]
    )
    asyncio.run(
        ws_search_semantic(
            hass,
            user_conn,
            {"id": 6, "type": "frigate_station/search/semantic", "query": "package delivery"},
        )
    )
    sem_item = user_conn.send_result.call_args.args[1]["results"][0]
    assert sem_item["search_distance"] == 0.14
    assert "sig=" in sem_item["thumbnail_url"]
    assert "sig=" in sem_item["snapshot_url"]
    assert "sig=" in sem_item["clip_url"]

    client.async_fetch_media = AsyncMock(return_value=(b"\xff\xd8\xff\xe0", "image/jpeg"))
    media_view = FrigateEventMediaView()
    media_resp = asyncio.run(
        media_view.get(_make_http_request(hass, sem_item["snapshot_url"]), "evt-sem-1", "snapshot.jpg")
    )
    assert media_resp.status == 200

    # 4. birdseye: get returns restream URLs, set_mode/toggle enforce admin RBAC
    asyncio.run(
        ws_birdseye(hass, user_conn, {"id": 7, "type": "frigate_station/birdseye", "action": "get"})
    )
    birdseye_get = user_conn.send_result.call_args.args[1]
    assert birdseye_get["stream_available"] is True
    assert birdseye_get["webrtc_http_url"].startswith("/api/frigate_station/webrtc/birdseye?")
    assert birdseye_get["webrtc_ws_url"].startswith("/api/frigate_station/webrtc/birdseye/ws?")
    assert birdseye_get["mse_ws_url"].startswith("/api/frigate_station/mse/birdseye/ws?")
    assert "sig=" in birdseye_get["webrtc_ws_url"]
    assert "sig=" in birdseye_get["mse_ws_url"]

    asyncio.run(
        ws_birdseye(
            hass,
            user_conn,
            {"id": 8, "type": "frigate_station/birdseye", "action": "toggle", "enabled": False},
        )
    )
    assert user_conn.send_error.call_args.args[1] == "unauthorized"

    client.async_set_camera_feature = AsyncMock(return_value={"value": "CONTINUOUS"})
    asyncio.run(
        ws_birdseye(
            hass,
            admin_conn,
            {"id": 9, "type": "frigate_station/birdseye", "action": "set_mode", "mode": "continuous"},
        )
    )
    assert admin_conn.send_result.call_args.args[1] == {"action": "set_mode", "mode": "continuous", "ok": True}
    assert coord.data.config.birdseye.mode == "continuous"
