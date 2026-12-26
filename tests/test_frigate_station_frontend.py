"""Tests for Frigate Station frontend panel registration, WS extensions, and bundle security."""

from __future__ import annotations

import asyncio
import re
import sys
import types
from pathlib import Path
from typing import Any
from unittest.mock import AsyncMock, MagicMock

import pytest

_REPO_ROOT = Path(__file__).resolve().parent.parent
if str(_REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(_REPO_ROOT))

# Ensure backend HA stubs are loaded cleanly without clobbering existing test stubs
from tests.test_frigate_station_backend import _install_ha_and_aiohttp_stubs  # noqa: E402

_install_ha_and_aiohttp_stubs()


def _install_frontend_ha_stubs() -> None:
    """Add panel_custom, frontend, and StaticPathConfig stubs if missing."""
    ha_http = sys.modules["homeassistant.components.http"]
    if not hasattr(ha_http, "StaticPathConfig"):
        class StaticPathConfig:
            def __init__(self, url_path: str, path: str, cache_headers: bool = True) -> None:
                self.url_path = url_path
                self.path = path
                self.cache_headers = cache_headers

        ha_http.StaticPathConfig = StaticPathConfig  # type: ignore[attr-defined]

    if "homeassistant.components.panel_custom" not in sys.modules:
        panel_custom = types.ModuleType("homeassistant.components.panel_custom")
        panel_custom.async_register_panel = AsyncMock()  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.panel_custom"] = panel_custom
        sys.modules["homeassistant.components"].panel_custom = panel_custom

    if "homeassistant.components.frontend" not in sys.modules:
        frontend = types.ModuleType("homeassistant.components.frontend")
        frontend.async_remove_panel = MagicMock()  # type: ignore[attr-defined]
        frontend.add_extra_js_url = MagicMock()  # type: ignore[attr-defined]
        frontend.remove_extra_js_url = MagicMock()  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.frontend"] = frontend
        sys.modules["homeassistant.components"].frontend = frontend


_install_frontend_ha_stubs()

from custom_components.frigate_station import (  # noqa: E402
    FrigateStationRuntime,
    async_setup_entry,
    async_unload_entry,
)
from custom_components.frigate_station.api import (  # noqa: E402
    FrigateApiClient,
    FrigateValidationError,
)
from custom_components.frigate_station.const import (  # noqa: E402
    DOMAIN,
    FRONTEND_URL_BASE,
    PANEL_URL_PATH,
    PANEL_WEBCOMPONENT,
)
from custom_components.frigate_station.models import (  # noqa: E402
    CameraMetadata,
    FrigateConfigSummary,
    FrigateStats,
    PtzCapabilities,
)
from custom_components.frigate_station.signing import MediaTokenSigner  # noqa: E402
from custom_components.frigate_station.ws_api import (  # noqa: E402
    ws_events_delete,
    ws_events_list,
    ws_ptz_command,
    ws_recordings_segments,
)


def _make_runtime(client: Any | None = None) -> FrigateStationRuntime:
    coord = MagicMock()
    coord.data = MagicMock()
    coord.data.allowed_cameras = frozenset({"cam_front", "cam_carport"})
    coord.data.config = FrigateConfigSummary(
        version="0.18.2",
        cameras={
            "cam_front": CameraMetadata(
                name="cam_front",
                ptz=PtzCapabilities(pan_tilt=True, zoom=True, presets=("Einfahrt",)),
                camera_fps=24.0,
            ),
        },
    )
    coord.data.stats = FrigateStats()
    return FrigateStationRuntime(
        client=client or MagicMock(),
        coordinator=coord,
        signer=MediaTokenSigner(),
        operation_mode="ui_bridge",
        media_token_ttl=180,
    )


def _make_connection(*, is_admin: bool = True) -> MagicMock:
    conn = MagicMock()
    conn.user = MagicMock()
    conn.user.id = "user-1"
    conn.user.is_admin = is_admin
    conn.send_result = MagicMock()
    conn.send_error = MagicMock()
    return conn


def test_panel_registration_and_unload_lifecycle(monkeypatch: pytest.MonkeyPatch) -> None:
    """Verify async_setup_entry registers static path + sidebar panel and unload cleans up."""
    from homeassistant.components import frontend, panel_custom
    from homeassistant.config_entries import ConfigEntry
    from homeassistant.core import HomeAssistant

    panel_mock = AsyncMock()
    remove_mock = MagicMock()
    add_extra_js_mock = MagicMock()
    remove_extra_js_mock = MagicMock()
    monkeypatch.setattr(panel_custom, "async_register_panel", panel_mock)
    monkeypatch.setattr(frontend, "async_remove_panel", remove_mock)
    monkeypatch.setattr(frontend, "add_extra_js_url", add_extra_js_mock, raising=False)
    monkeypatch.setattr(frontend, "remove_extra_js_url", remove_extra_js_mock, raising=False)

    hass = HomeAssistant()
    hass.http.async_register_static_paths = AsyncMock()
    monkeypatch.setattr(
        "custom_components.frigate_station.async_get_clientsession",
        lambda *_args, **_kwargs: MagicMock(),
    )

    fake_coord = MagicMock()
    fake_coord.async_config_entry_first_refresh = AsyncMock()
    monkeypatch.setattr(
        "custom_components.frigate_station.FrigateStationCoordinator",
        lambda *_args, **_kwargs: fake_coord,
    )

    entry = ConfigEntry(
        entry_id="entry-frontend-1",
        data={"base_url": "http://frigate.example.local:5000"},
    )

    ok = asyncio.run(async_setup_entry(hass, entry))
    assert ok is True
    assert DOMAIN in hass.data
    hass.http.async_register_static_paths.assert_awaited_once()
    static_cfg = hass.http.async_register_static_paths.call_args.args[0][0]
    assert static_cfg.url_path == FRONTEND_URL_BASE

    panel_mock.assert_awaited_once()
    kwargs = panel_mock.call_args.kwargs
    assert kwargs["webcomponent_name"] == PANEL_WEBCOMPONENT
    assert kwargs["frontend_url_path"] == PANEL_URL_PATH
    assert re.fullmatch(
        rf"{re.escape(FRONTEND_URL_BASE)}/frigate-station-panel\.js\?v=[0-9a-f]{{12}}",
        kwargs["module_url"],
    )
    add_extra_js_mock.assert_called_once_with(hass, kwargs["module_url"])

    unloaded = asyncio.run(async_unload_entry(hass, entry))
    assert unloaded is True
    remove_mock.assert_called_once_with(hass, PANEL_URL_PATH)
    remove_extra_js_mock.assert_called_once_with(hass, kwargs["module_url"])


def test_ws_recordings_segments_validation_and_success() -> None:
    """Verify recordings/segments validates camera allowlist and bounded time windows."""
    from homeassistant.core import HomeAssistant

    hass = HomeAssistant()
    client = MagicMock()
    client.async_get_recording_segments = AsyncMock(
        return_value=[{"id": "s1", "start_time": 100.0, "end_time": 160.0, "duration": 60.0, "motion": 5, "objects": 1, "events": 1}]
    )
    hass.data[DOMAIN] = {"e1": _make_runtime(client)}
    conn = _make_connection()

    asyncio.run(
        ws_recordings_segments(
            hass,
            conn,
            {
                "id": 1,
                "type": f"{DOMAIN}/recordings/segments",
                "camera": "cam_front",
                "after": 100.0,
                "before": 200.0,
            },
        )
    )
    conn.send_result.assert_called_once()
    payload = conn.send_result.call_args.args[1]
    assert payload["camera"] == "cam_front"
    assert len(payload["segments"]) == 1

    # Disallowed camera rejected
    conn_bad = _make_connection()
    asyncio.run(
        ws_recordings_segments(
            hass,
            conn_bad,
            {
                "id": 2,
                "type": f"{DOMAIN}/recordings/segments",
                "camera": "evil_cam",
                "after": 100.0,
                "before": 200.0,
            },
        )
    )
    conn_bad.send_error.assert_called_once()
    assert conn_bad.send_error.call_args.args[1] == "invalid_input"


def test_api_recording_and_ptz_validation() -> None:
    """Verify FrigateApiClient validates PTZ actions/directions and recording time windows."""
    client = FrigateApiClient(MagicMock(), "http://frigate.example.local:5000")

    with pytest.raises(FrigateValidationError):
        asyncio.run(client.async_get_recording_segments("cam_front", after=200, before=100))

    with pytest.raises(FrigateValidationError):
        asyncio.run(
            client.async_get_recording_segments(
                "cam_front", after=0, before=10 * 86400
            )
        )

    with pytest.raises(FrigateValidationError):
        asyncio.run(
            client.async_send_ptz_command("cam_front", "move", direction="diagonal")
        )


def test_ws_ptz_command_and_events_delete_rbac() -> None:
    """Verify PTZ commands dispatch cleanly and events/delete enforces admin RBAC."""
    from homeassistant.core import HomeAssistant

    hass = HomeAssistant()
    client = MagicMock()
    client.async_send_ptz_command = AsyncMock()
    client.async_delete_event = AsyncMock()
    client.async_get_events = AsyncMock(return_value=[])
    hass.data[DOMAIN] = {"e1": _make_runtime(client)}

    # PTZ command
    conn = _make_connection(is_admin=False)
    asyncio.run(
        ws_ptz_command(
            hass,
            conn,
            {
                "id": 10,
                "type": f"{DOMAIN}/ptz/command",
                "camera": "cam_front",
                "action": "move",
                "direction": "up",
                "speed": 0.5,
            },
        )
    )
    client.async_send_ptz_command.assert_awaited_once()
    conn.send_result.assert_called_once()

    # Non-admin blocked from deleting events
    conn_non_admin = _make_connection(is_admin=False)
    asyncio.run(
        ws_events_delete(
            hass,
            conn_non_admin,
            {"id": 11, "type": f"{DOMAIN}/events/delete", "event_id": "ev-1"},
        )
    )
    conn_non_admin.send_error.assert_called_once()
    assert conn_non_admin.send_error.call_args.args[1] == "unauthorized"
    client.async_delete_event.assert_not_awaited()

    # Admin allowed to delete events
    conn_admin = _make_connection(is_admin=True)
    asyncio.run(
        ws_events_delete(
            hass,
            conn_admin,
            {"id": 12, "type": f"{DOMAIN}/events/delete", "event_id": "ev-1"},
        )
    )
    client.async_delete_event.assert_awaited_once_with("ev-1")
    conn_admin.send_result.assert_called_once()

    # sub_labels forwarded in events/list
    conn_list = _make_connection()
    asyncio.run(
        ws_events_list(
            hass,
            conn_list,
            {"id": 13, "type": f"{DOMAIN}/events/list", "sub_labels": ["Alice"]},
        )
    )
    assert client.async_get_events.call_args.kwargs["sub_labels"] == ["Alice"]


def test_frontend_bundle_exists_and_source_has_no_unsafe_sinks() -> None:
    """Verify compiled bundle exists and TypeScript sources contain no XSS/eval/CDN sinks."""
    frontend_dir = _REPO_ROOT / "custom_components" / "frigate_station" / "frontend"
    bundle = frontend_dir / "dist" / "frigate-station-panel.js"
    assert bundle.is_file(), f"Missing built bundle at {bundle}"
    content = bundle.read_text(encoding="utf-8")
    assert len(content) > 10_000
    assert "frigate-station-panel" in content
    assert "frigate-station-camera-card" in content
    assert "frigate-station-events-card" in content

    forbidden_patterns = (
        re.compile(r"\bunsafeHTML\b"),
        re.compile(r"\.innerHTML\b"),
        re.compile(r"\.outerHTML\b"),
        re.compile(r"\beval\s*\("),
        re.compile(r"\bnew\s+Function\s*\("),
        re.compile(r"https?://"),
    )
    for ts_file in (frontend_dir / "src").rglob("*.ts"):
        src = ts_file.read_text(encoding="utf-8")
        for pat in forbidden_patterns:
            assert not pat.search(src), f"Forbidden pattern {pat.pattern!r} in {ts_file}"
