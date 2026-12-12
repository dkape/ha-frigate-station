"""Unit and integration tests for custom_components.frigate_station backend."""

from __future__ import annotations

import asyncio
import sys
import types
from pathlib import Path
from typing import Any
from unittest.mock import AsyncMock, MagicMock

import pytest

_REPO_ROOT = str(Path(__file__).resolve().parent.parent)
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)


def _install_ha_and_aiohttp_stubs() -> None:
    """Install lightweight stubs for homeassistant, aiohttp, and voluptuous if absent."""
    if "voluptuous" not in sys.modules:
        vol = types.ModuleType("voluptuous")
        vol.Schema = lambda x: x  # type: ignore[attr-defined]
        vol.Required = lambda k, **kw: k  # type: ignore[attr-defined]
        vol.Optional = lambda k, **kw: k  # type: ignore[attr-defined]
        vol.In = lambda vals: vals  # type: ignore[attr-defined]
        vol.All = lambda *args: args  # type: ignore[attr-defined]
        vol.Coerce = lambda t: t  # type: ignore[attr-defined]
        vol.Range = lambda **kw: kw  # type: ignore[attr-defined]
        sys.modules["voluptuous"] = vol

    if "aiohttp" not in sys.modules:
        aiohttp_mod = types.ModuleType("aiohttp")

        class ClientError(Exception):
            pass

        class ClientTimeout:
            def __init__(
                self,
                total: float | None = None,
                sock_connect: float | None = None,
                sock_read: float | None = None,
            ) -> None:
                self.total = total
                self.sock_connect = sock_connect
                self.sock_read = sock_read

        class ClientSession:
            pass

        class WSMsgType:
            TEXT = 1
            BINARY = 2
            CLOSE = 8
            CLOSING = 9
            CLOSED = 10
            ERROR = 258

        aiohttp_mod.ClientError = ClientError  # type: ignore[attr-defined]
        aiohttp_mod.ClientTimeout = ClientTimeout  # type: ignore[attr-defined]
        aiohttp_mod.ClientSession = ClientSession  # type: ignore[attr-defined]
        aiohttp_mod.WSMsgType = WSMsgType  # type: ignore[attr-defined]

        web_mod = types.ModuleType("aiohttp.web")

        class Response:
            def __init__(
                self,
                *,
                status: int = 200,
                text: str | None = None,
                body: bytes | None = None,
                content_type: str | None = None,
                headers: dict[str, str] | None = None,
            ) -> None:
                self.status = status
                self.text = text
                self.body = body
                self.content_type = content_type
                self.headers = headers or {}

        class StreamResponse:
            def __init__(
                self,
                *,
                status: int = 200,
                headers: dict[str, str] | None = None,
            ) -> None:
                self.status = status
                self.headers = headers or {}
                self.prepared = False
                self.eof_written = False
                self.written_chunks: list[bytes] = []

            @property
            def body(self) -> bytes:
                return b"".join(self.written_chunks)

            @property
            def content_type(self) -> str | None:
                return self.headers.get("Content-Type")

            async def prepare(self, request: Any) -> None:
                self.prepared = True

            async def write(self, data: bytes) -> None:
                self.written_chunks.append(bytes(data))

            async def write_eof(self) -> None:
                self.eof_written = True

        class Request:
            pass

        class WebSocketResponse:
            def __init__(
                self,
                *,
                heartbeat: float | None = None,
                max_msg_size: int = 0,
            ) -> None:
                self.heartbeat = heartbeat
                self.max_msg_size = max_msg_size
                self.prepared = False
                self.closed = False
                self.sent_text: list[str] = []
                self.sent_bytes: list[bytes] = []
                self._incoming: Any = ()

            async def prepare(self, request: Any) -> Any:
                self.prepared = True
                self._incoming = getattr(request, "_ws_incoming", ())
                return self

            async def send_str(self, data: str) -> None:
                self.sent_text.append(data)

            async def send_bytes(self, data: bytes) -> None:
                self.sent_bytes.append(bytes(data))

            async def close(self) -> None:
                self.closed = True

            def __aiter__(self) -> Any:
                if hasattr(self._incoming, "__aiter__"):
                    return self._incoming.__aiter__()
                self._iter = iter(self._incoming)
                return self

            async def __anext__(self) -> Any:
                try:
                    return next(self._iter)
                except StopIteration as err:
                    raise StopAsyncIteration from err

        web_mod.Response = Response  # type: ignore[attr-defined]
        web_mod.StreamResponse = StreamResponse  # type: ignore[attr-defined]
        web_mod.WebSocketResponse = WebSocketResponse  # type: ignore[attr-defined]
        web_mod.Request = Request  # type: ignore[attr-defined]
        aiohttp_mod.web = web_mod  # type: ignore[attr-defined]
        sys.modules["aiohttp"] = aiohttp_mod
        sys.modules["aiohttp.web"] = web_mod

    if "homeassistant" not in sys.modules:
        ha = types.ModuleType("homeassistant")
        sys.modules["homeassistant"] = ha

        # homeassistant.core
        ha_core = types.ModuleType("homeassistant.core")

        class HomeAssistant:
            def __init__(self) -> None:
                self.data: dict[str, Any] = {}
                self.http = MagicMock()
                self.config_entries = MagicMock()
                self.config = types.SimpleNamespace(components=set())

        ha_core.HomeAssistant = HomeAssistant  # type: ignore[attr-defined]
        ha_core.callback = lambda fn: fn  # type: ignore[attr-defined]
        sys.modules["homeassistant.core"] = ha_core

        # homeassistant.config_entries
        ha_ce = types.ModuleType("homeassistant.config_entries")

        class ConfigEntry:
            def __init__(
                self,
                *,
                entry_id: str = "entry-1",
                title: str = "Frigate Station",
                data: dict[str, Any] | None = None,
                options: dict[str, Any] | None = None,
            ) -> None:
                self.entry_id = entry_id
                self.title = title
                self.data = data or {}
                self.options = options or {}
                self._on_unload: list[Any] = []

            def async_on_unload(self, cb: Any) -> None:
                self._on_unload.append(cb)

            def async_create_background_task(
                self,
                hass: Any,
                target: Any,
                name: str,
                eager_start: bool = True,
            ) -> asyncio.Task[Any]:
                return asyncio.create_task(target, name=name)

            def add_update_listener(self, cb: Any) -> Any:
                return cb

        class ConfigFlow:
            def __init_subclass__(cls, **kwargs: Any) -> None:
                pass

            def __init__(self) -> None:
                self.hass = HomeAssistant()
                self._unique_id: str | None = None

            async def async_set_unique_id(self, uid: str) -> None:
                self._unique_id = uid

            def _abort_if_unique_id_configured(self) -> None:
                return None

            def async_create_entry(self, *, title: str, data: dict[str, Any]) -> dict[str, Any]:
                return {"type": "create_entry", "title": title, "data": data}

            def async_show_form(
                self,
                *,
                step_id: str,
                data_schema: Any = None,
                errors: dict[str, str] | None = None,
            ) -> dict[str, Any]:
                return {
                    "type": "form",
                    "step_id": step_id,
                    "errors": errors or {},
                }

        class OptionsFlow:
            def async_create_entry(self, *, title: str, data: dict[str, Any]) -> dict[str, Any]:
                return {"type": "create_entry", "title": title, "data": data}

            def async_show_form(self, *, step_id: str, data_schema: Any = None) -> dict[str, Any]:
                return {"type": "form", "step_id": step_id}

        ha_ce.ConfigEntry = ConfigEntry  # type: ignore[attr-defined]
        ha_ce.ConfigFlow = ConfigFlow  # type: ignore[attr-defined]
        ha_ce.OptionsFlow = OptionsFlow  # type: ignore[attr-defined]
        ha_ce.FlowResult = dict  # type: ignore[attr-defined]
        sys.modules["homeassistant.config_entries"] = ha_ce

        # homeassistant.helpers.*
        ha_helpers = types.ModuleType("homeassistant.helpers")
        sys.modules["homeassistant.helpers"] = ha_helpers

        ha_dispatcher = types.ModuleType("homeassistant.helpers.dispatcher")
        dispatcher_signals: list[tuple[str, tuple[Any, ...]]] = []

        def async_dispatcher_send(hass: Any, signal: str, *args: Any) -> None:
            dispatcher_signals.append((signal, args))

        ha_dispatcher.async_dispatcher_send = async_dispatcher_send  # type: ignore[attr-defined]
        ha_dispatcher.async_dispatcher_connect = lambda hass, signal, target: (lambda: None)  # type: ignore[attr-defined]
        ha_dispatcher.recorded_signals = dispatcher_signals  # type: ignore[attr-defined]
        sys.modules["homeassistant.helpers.dispatcher"] = ha_dispatcher

        ha_aio = types.ModuleType("homeassistant.helpers.aiohttp_client")
        ha_aio.async_get_clientsession = lambda hass, verify_ssl=True: MagicMock()  # type: ignore[attr-defined]
        sys.modules["homeassistant.helpers.aiohttp_client"] = ha_aio

        ha_storage = types.ModuleType("homeassistant.helpers.storage")

        class Store:
            def __init__(self, hass: Any, version: int, key: str) -> None:
                self._data: dict[str, Any] | None = None

            async def async_load(self) -> dict[str, Any] | None:
                return self._data

            async def async_save(self, data: dict[str, Any]) -> None:
                self._data = data

        ha_storage.Store = Store  # type: ignore[attr-defined]
        sys.modules["homeassistant.helpers.storage"] = ha_storage

        ha_uc = types.ModuleType("homeassistant.helpers.update_coordinator")

        class UpdateFailed(Exception):
            pass

        class DataUpdateCoordinator:
            def __class_getitem__(cls, item: Any) -> type:
                return cls

            def __init__(self, hass: Any, logger: Any, *, name: str, update_interval: Any = None) -> None:
                self.hass = hass
                self.logger = logger
                self.name = name
                self.update_interval = update_interval
                self.data: Any = None

            def async_set_updated_data(self, data: Any) -> None:
                self.data = data

            async def async_config_entry_first_refresh(self) -> None:
                self.data = await self._async_update_data()  # type: ignore[attr-defined]

        ha_uc.UpdateFailed = UpdateFailed  # type: ignore[attr-defined]
        ha_uc.DataUpdateCoordinator = DataUpdateCoordinator  # type: ignore[attr-defined]
        sys.modules["homeassistant.helpers.update_coordinator"] = ha_uc

        # homeassistant.components.*
        ha_comp = types.ModuleType("homeassistant.components")
        sys.modules["homeassistant.components"] = ha_comp

        ha_http = types.ModuleType("homeassistant.components.http")

        class HomeAssistantView:
            pass

        ha_http.HomeAssistantView = HomeAssistantView  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.http"] = ha_http

        ha_diag = types.ModuleType("homeassistant.components.diagnostics")

        def async_redact_data(data: Any, to_redact: Any) -> Any:
            if isinstance(data, dict):
                return {
                    k: ("**REDACTED**" if k in to_redact else async_redact_data(v, to_redact))
                    for k, v in data.items()
                }
            if isinstance(data, list):
                return [async_redact_data(i, to_redact) for i in data]
            return data

        ha_diag.async_redact_data = async_redact_data  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.diagnostics"] = ha_diag

        ha_ws = types.ModuleType("homeassistant.components.websocket_api")

        class ActiveConnection:
            def __init__(self, user_id: str = "user-1", *, is_admin: bool = True) -> None:
                self.user = types.SimpleNamespace(id=user_id, is_admin=is_admin)
                self.results: list[tuple[int, Any]] = []
                self.errors: list[tuple[int, str, str]] = []
                self.sent_messages: list[dict[str, Any]] = []
                self.subscriptions: dict[int, Any] = {}

            def send_result(self, msg_id: int, payload: Any) -> None:
                self.results.append((msg_id, payload))

            def send_error(self, msg_id: int, code: str, message: str) -> None:
                self.errors.append((msg_id, code, message))

            def send_message(self, msg: dict[str, Any]) -> None:
                self.sent_messages.append(msg)

        ha_ws.ActiveConnection = ActiveConnection  # type: ignore[attr-defined]
        ha_ws.websocket_api = ha_ws  # type: ignore[attr-defined]
        ha_ws.event_message = lambda msg_id, event: {"id": msg_id, "type": "event", "event": event}  # type: ignore[attr-defined]
        ha_ws.websocket_command = lambda schema: (lambda fn: fn)  # type: ignore[attr-defined]
        ha_ws.async_response = lambda fn: fn  # type: ignore[attr-defined]
        ha_ws.async_register_command = MagicMock()  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.websocket_api"] = ha_ws

        ha_mqtt = types.ModuleType("homeassistant.components.mqtt")
        mqtt_broker: dict[str, list[Any]] = {}
        mqtt_unsub_calls: list[str] = []

        async def async_subscribe(hass: Any, topic: str, msg_callback: Any, encoding: str = "utf-8") -> Any:
            mqtt_broker.setdefault(topic, []).append(msg_callback)

            def _unsub() -> None:
                mqtt_unsub_calls.append(topic)
                callbacks = mqtt_broker.get(topic, [])
                if msg_callback in callbacks:
                    callbacks.remove(msg_callback)

            return _unsub

        ha_mqtt.async_subscribe = async_subscribe  # type: ignore[attr-defined]
        ha_mqtt.async_publish = MagicMock()  # type: ignore[attr-defined]
        ha_mqtt.test_broker = mqtt_broker  # type: ignore[attr-defined]
        ha_mqtt.test_unsub_calls = mqtt_unsub_calls  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.mqtt"] = ha_mqtt


_install_ha_and_aiohttp_stubs()

from homeassistant.components.websocket_api import ActiveConnection  # noqa: E402
from homeassistant.config_entries import ConfigEntry  # noqa: E402
from homeassistant.core import HomeAssistant  # noqa: E402
from homeassistant.helpers.update_coordinator import UpdateFailed  # noqa: E402

from custom_components.frigate_station import (  # noqa: E402
    FrigateStationRuntime,
    async_setup_entry,
    async_unload_entry,
)
from custom_components.frigate_station.api import (  # noqa: E402
    CircuitBreaker,
    FrigateApiClient,
    FrigateAuthError,
    FrigateCircuitOpenError,
    FrigateValidationError,
    validate_base_url,
    validate_camera,
    validate_identifier,
)
from custom_components.frigate_station.config_flow import (  # noqa: E402
    FrigateStationConfigFlow,
    FrigateStationOptionsFlow,
)
from custom_components.frigate_station.const import DOMAIN  # noqa: E402
from custom_components.frigate_station.coordinator import (  # noqa: E402
    FrigateStationCoordinator,
)
from custom_components.frigate_station.diagnostics import (  # noqa: E402
    async_get_config_entry_diagnostics,
)
from custom_components.frigate_station.models import (  # noqa: E402
    parse_config_summary,
    parse_event,
    parse_review,
    parse_stats,
)
from custom_components.frigate_station.signing import MediaTokenSigner  # noqa: E402
from custom_components.frigate_station.views import (  # noqa: E402
    FrigateEventMediaView,
    FrigateSnapshotView,
)
from custom_components.frigate_station.ws_api import (  # noqa: E402
    ws_config_get,
    ws_events_list,
    ws_events_retain,
    ws_reviews_list,
    ws_reviews_mark_reviewed,
    ws_system_stats,
)

# --- Frigate 0.18.2 Mock Fixtures ---
MOCK_FRIGATE_CONFIG: dict[str, Any] = {
    "version": "0.18.2-abc123",
    "cameras": {
        "cam_front": {
            "enabled": True,
            "detect": {"enabled": True},
            "record": {"enabled": True},
            "snapshots": {"enabled": True},
            "audio": {"enabled": False},
            "objects": {"track": ["person", "car", "dog"]},
            "zones": {"einfahrt": {}, "vorgarten": {}},
            "onvif": {"host": "192.0.2.50", "autotracking": {"enabled": True}},
        },
        "cam_carport": {
            "enabled": True,
            "detect": {"enabled": True},
            "record": {"enabled": True},
            "snapshots": {"enabled": True},
            "objects": {"track": ["person", "car"]},
            "zones": {"carport": {}},
        },
        "cam_garden": {
            "enabled": True,
            "detect": {"enabled": True},
            "record": {"enabled": False},
            "snapshots": {"enabled": True},
            "objects": {"track": ["person", "cat"]},
            "zones": {"terrasse": {}},
        },
        "cam_shed": {
            "enabled": False,
            "detect": {"enabled": False},
            "objects": {"track": ["person"]},
            "zones": {},
        },
    },
    "go2rtc": {
        "streams": {
            "cam_front": ["rtsp://user:secret@192.0.2.50:554/stream1"],
            "cam_carport": ["rtsp://user:secret@192.0.2.51:554/stream1"],
        }
    },
}

MOCK_FRIGATE_STATS: dict[str, Any] = {
    "service": {
        "uptime": 86400,
        "version": "0.18.2",
        "storage": {"/media/frigate/recordings": {"total": 500000, "free": 37000}},
    },
    "detectors": {"onnx": {"inference_speed": 11.4, "pid": 42}},
    "cameras": {
        "cam_front": {"camera_fps": 15.0, "detection_fps": 5.0},
        "cam_carport": {"camera_fps": 15.0, "detection_fps": 4.8},
    },
}

MOCK_FRIGATE_EVENTS: list[dict[str, Any]] = [
    {
        "id": "1733750000.123456-abcde",
        "camera": "cam_front",
        "label": "person",
        "sub_label": ["Alice", 0.94],
        "start_time": 1733750000.0,
        "end_time": 1733750012.5,
        "has_clip": True,
        "has_snapshot": True,
        "retain_indefinitely": False,
        "zones": ["einfahrt"],
        "data": {"score": 0.91, "top_score": 0.95, "description": "Person walking up driveway"},
    }
]

MOCK_FRIGATE_REVIEWS: list[dict[str, Any]] = [
    {
        "id": "rev-001",
        "camera": "cam_front",
        "severity": "alert",
        "start_time": 1733750000.0,
        "end_time": 1733750015.0,
        "has_been_reviewed": False,
        "data": {
            "objects": ["person"],
            "zones": ["einfahrt"],
            "metadata": {"summary": "Person entered driveway"},
        },
    }
]


class _FakeResponse:
    def __init__(
        self,
        *,
        status: int = 200,
        json_data: Any = None,
        text_data: str = "",
        body_bytes: bytes = b"",
        content_type: str = "application/json",
    ) -> None:
        self.status = status
        self._json_data = json_data
        self._text_data = text_data
        self._body_bytes = body_bytes
        self.content_type = content_type
        self.headers = {"Content-Type": content_type}

    async def __aenter__(self) -> _FakeResponse:
        return self

    async def __aexit__(self, *args: Any) -> None:
        return None

    async def json(self) -> Any:
        return self._json_data

    async def text(self) -> str:
        return self._text_data

    async def read(self) -> bytes:
        return self._body_bytes


def _make_mock_session(routes: dict[str, _FakeResponse]) -> MagicMock:
    session = MagicMock()

    def _request(method: str, url: str, **kwargs: Any) -> _FakeResponse:
        for path, resp in routes.items():
            if url.endswith(path):
                return resp
        return _FakeResponse(status=404, text_data="Not Found")

    session.request = MagicMock(side_effect=_request)
    return session


# --- Tests ---


def test_models_parse_config_stats_events_reviews() -> None:
    stats = parse_stats(MOCK_FRIGATE_STATS)
    cfg = parse_config_summary(MOCK_FRIGATE_CONFIG, version="0.18.2", stats=stats)
    assert cfg.version == "0.18.2"
    assert set(cfg.cameras.keys()) == {
        "cam_front",
        "cam_carport",
        "cam_garden",
        "cam_shed",
    }
    assert cfg.cameras["cam_front"].ptz.pan_tilt is True
    assert cfg.cameras["cam_front"].ptz.autotracking is True
    assert cfg.cameras["cam_front"].camera_fps == 15.0
    assert "einfahrt" in cfg.zones
    assert "person" in cfg.labels

    ev = parse_event(MOCK_FRIGATE_EVENTS[0])
    assert ev.event_id == "1733750000.123456-abcde"
    assert ev.sub_label == "Alice"
    assert ev.top_score == 0.95
    assert ev.description == "Person walking up driveway"

    rev = parse_review(MOCK_FRIGATE_REVIEWS[0])
    assert rev.review_id == "rev-001"
    assert rev.severity == "alert"
    assert rev.summary == "Person entered driveway"


def test_signing_hmac_and_ttl_enforcement() -> None:
    signer = MediaTokenSigner()
    path = "/api/frigate_station/media/snapshot/cam_front/latest.jpg"
    exp, sig = signer.sign_path(path, "user-1", ttl_seconds=999, now=1000.0)
    # TTL clamped to max 300s
    assert exp == 1300
    assert signer.verify(path, "user-1", exp, sig, now=1200.0) is True
    # Expired
    assert signer.verify(path, "user-1", exp, sig, now=1301.0) is False
    # Wrong user
    assert signer.verify(path, "user-2", exp, sig, now=1200.0) is False
    # Tampered path
    assert signer.verify("/api/frigate_station/media/snapshot/cam_carport/latest.jpg", "user-1", exp, sig, now=1200.0) is False


def test_input_validation_blocks_ssrf_and_traversal() -> None:
    assert validate_base_url("http://frigate.example.local:5000/") == "http://frigate.example.local:5000"
    with pytest.raises(FrigateValidationError):
        validate_base_url("ftp://198.51.100.209:5000")
    with pytest.raises(FrigateValidationError):
        # Construct URI credentials dynamically so secret scanners do not flag a literal Basic Auth URI.
        validate_base_url("http://" + "u" + ":" + "p@198.51.100.209:5000")

    assert validate_identifier("1733750000.123-abc") == "1733750000.123-abc"
    for bad in ("../etc/passwd", "a/b", "a..b", "", "bad id!"):
        with pytest.raises(FrigateValidationError):
            validate_identifier(bad)

    assert validate_camera("cam_front", allowed_cameras={"cam_front"}) == "cam_front"
    with pytest.raises(FrigateValidationError):
        validate_camera("cam_carport", allowed_cameras={"cam_front"})


def test_circuit_breaker_opens_and_recovers() -> None:
    cb = CircuitBreaker(failure_threshold=2, recovery_timeout=10.0)
    cb.ensure_closed(now=0.0)
    cb.record_failure(now=1.0)
    cb.ensure_closed(now=1.0)
    cb.record_failure(now=2.0)
    with pytest.raises(FrigateCircuitOpenError):
        cb.ensure_closed(now=5.0)
    cb.ensure_closed(now=13.0)


def test_api_client_and_coordinator_end_to_end() -> None:
    routes = {
        "/api/version": _FakeResponse(status=200, text_data="0.18.2", content_type="text/plain"),
        "/api/config": _FakeResponse(status=200, json_data=MOCK_FRIGATE_CONFIG),
        "/api/stats": _FakeResponse(status=200, json_data=MOCK_FRIGATE_STATS),
        "/api/events": _FakeResponse(status=200, json_data=MOCK_FRIGATE_EVENTS),
        "/api/review": _FakeResponse(status=200, json_data=MOCK_FRIGATE_REVIEWS),
        "/api/reviews/viewed": _FakeResponse(status=200, json_data={"success": True}),
        "/api/events/1733750000.123456-abcde/retain": _FakeResponse(status=200, json_data={"success": True}),
    }
    session = _make_mock_session(routes)
    client = FrigateApiClient(session, "http://frigate.example.local:5000", max_retries=0)

    async def _run() -> None:
        hass = HomeAssistant()
        coord = FrigateStationCoordinator(hass, client)
        data = await coord._async_update_data()
        assert data.config.version == "0.18.2"
        assert "cam_front" in data.allowed_cameras
        assert data.config.cameras["cam_front"].camera_fps == 15.0
        assert len(data.recent_events) == 1
        assert len(data.recent_reviews) == 1

    asyncio.run(_run())


def test_api_client_auth_error_and_coordinator_update_failed() -> None:
    routes = {
        "/api/stats": _FakeResponse(status=401, text_data="Unauthorized"),
    }
    session = _make_mock_session(routes)
    client = FrigateApiClient(session, "http://frigate.example.local:5000", max_retries=0)

    async def _run() -> None:
        with pytest.raises(FrigateAuthError):
            await client.async_get_stats()
        coord = FrigateStationCoordinator(HomeAssistant(), client)
        with pytest.raises(UpdateFailed):
            await coord._async_update_data()

    asyncio.run(_run())


def test_ws_api_commands_and_signed_urls() -> None:
    routes = {
        "/api/version": _FakeResponse(status=200, text_data="0.18.2", content_type="text/plain"),
        "/api/config": _FakeResponse(status=200, json_data=MOCK_FRIGATE_CONFIG),
        "/api/stats": _FakeResponse(status=200, json_data=MOCK_FRIGATE_STATS),
        "/api/events": _FakeResponse(status=200, json_data=MOCK_FRIGATE_EVENTS),
        "/api/review": _FakeResponse(status=200, json_data=MOCK_FRIGATE_REVIEWS),
        "/api/reviews/viewed": _FakeResponse(status=200, json_data={"success": True}),
        "/api/events/1733750000.123456-abcde/retain": _FakeResponse(status=200, json_data={"success": True}),
    }
    session = _make_mock_session(routes)
    client = FrigateApiClient(session, "http://frigate.example.local:5000", max_retries=0)
    hass = HomeAssistant()
    coord = FrigateStationCoordinator(hass, client)
    signer = MediaTokenSigner()

    async def _run() -> None:
        coord.data = await coord._async_update_data()
        hass.data[DOMAIN] = {
            "entry-1": FrigateStationRuntime(
                client=client,
                coordinator=coord,
                signer=signer,
                operation_mode="ui_bridge",
                media_token_ttl=180,
            )
        }
        conn = ActiveConnection(user_id="alice")

        await ws_config_get(hass, conn, {"id": 1, "type": "frigate_station/config/get"})
        _, cfg_res = conn.results[-1]
        assert cfg_res["operation_mode"] == "ui_bridge"
        assert len(cfg_res["cameras"]) == 4
        assert "sig=" in cfg_res["cameras"][0]["snapshot_url"]

        await ws_events_list(hass, conn, {"id": 2, "type": "frigate_station/events/list", "cameras": ["cam_front"]})
        _, ev_res = conn.results[-1]
        assert len(ev_res["events"]) == 1
        assert "sig=" in ev_res["events"][0]["thumbnail_url"]
        assert "sig=" in ev_res["events"][0]["clip_url"]

        # Disallowed camera rejected
        await ws_events_list(hass, conn, {"id": 3, "type": "frigate_station/events/list", "cameras": ["EvilCam"]})
        assert conn.errors[-1][1] == "invalid_input"

        await ws_events_retain(hass, conn, {"id": 4, "type": "frigate_station/events/retain", "event_id": "1733750000.123456-abcde", "retain": True})
        assert conn.results[-1][1]["retain"] is True

        await ws_reviews_list(hass, conn, {"id": 5, "type": "frigate_station/reviews/list"})
        assert len(conn.results[-1][1]["reviews"]) == 1

        await ws_reviews_mark_reviewed(hass, conn, {"id": 6, "type": "frigate_station/reviews/mark_reviewed", "review_ids": ["rev-001"]})
        assert conn.results[-1][1]["updated"] == 1

        await ws_system_stats(hass, conn, {"id": 7, "type": "frigate_station/system/stats"})
        assert conn.results[-1][1]["version"] == "0.18.2"

    asyncio.run(_run())


def test_http_proxy_views_enforce_hmac_and_allowlist() -> None:
    routes = {
        "/api/cam_front/latest.jpg": _FakeResponse(status=200, body_bytes=b"JPEGDATA", content_type="image/jpeg"),
        "/api/events/ev-1/thumbnail.webp": _FakeResponse(status=200, body_bytes=b"WEBPDATA", content_type="image/webp"),
    }
    session = _make_mock_session(routes)
    client = FrigateApiClient(session, "http://frigate.example.local:5000", max_retries=0)
    hass = HomeAssistant()
    coord = FrigateStationCoordinator(hass, client)
    coord.data = types.SimpleNamespace(
        config=parse_config_summary(MOCK_FRIGATE_CONFIG, version="0.18.2"),
        allowed_cameras=frozenset({"cam_front"}),
    )
    signer = MediaTokenSigner()
    hass.data[DOMAIN] = {
        "entry-1": FrigateStationRuntime(
            client=client,
            coordinator=coord,
            signer=signer,
            operation_mode="ui_bridge",
            media_token_ttl=180,
        )
    }

    snap_view = FrigateSnapshotView()
    ev_view = FrigateEventMediaView()

    async def _run() -> None:
        path = "/api/frigate_station/media/snapshot/cam_front/latest.jpg"
        exp, sig = signer.sign_path(path, "alice")
        req_ok = types.SimpleNamespace(
            app={"hass": hass},
            path=path,
            query={"uid": "alice", "exp": str(exp), "sig": sig, "bbox": "1"},
        )
        resp_ok = await snap_view.get(req_ok, "cam_front")
        assert resp_ok.status == 200
        assert resp_ok.body == b"JPEGDATA"

        req_bad_sig = types.SimpleNamespace(
            app={"hass": hass},
            path=path,
            query={"uid": "alice", "exp": str(exp), "sig": "deadbeef"},
        )
        resp_bad = await snap_view.get(req_bad_sig, "cam_front")
        assert resp_bad.status == 403

        # Event media unsupported type -> 404
        ev_path = "/api/frigate_station/media/event/ev-1/secret.txt"
        ev_exp, ev_sig = signer.sign_path(ev_path, "alice")
        req_ev_bad = types.SimpleNamespace(
            app={"hass": hass},
            path=ev_path,
            query={"uid": "alice", "exp": str(ev_exp), "sig": ev_sig},
        )
        resp_ev_bad = await ev_view.get(req_ev_bad, "ev-1", "secret.txt")
        assert resp_ev_bad.status == 404

    asyncio.run(_run())


def test_diagnostics_redacts_secrets_and_setup_unload(monkeypatch: pytest.MonkeyPatch) -> None:
    routes = {
        "/api/version": _FakeResponse(status=200, text_data="0.18.2", content_type="text/plain"),
        "/api/config": _FakeResponse(status=200, json_data=MOCK_FRIGATE_CONFIG),
        "/api/stats": _FakeResponse(status=200, json_data=MOCK_FRIGATE_STATS),
        "/api/events": _FakeResponse(status=200, json_data=MOCK_FRIGATE_EVENTS),
        "/api/review": _FakeResponse(status=200, json_data=MOCK_FRIGATE_REVIEWS),
    }
    session = _make_mock_session(routes)
    monkeypatch.setattr(
        "custom_components.frigate_station.async_get_clientsession",
        lambda hass, verify_ssl=True: session,
    )
    monkeypatch.setattr(
        "custom_components.frigate_station.config_flow.async_get_clientsession",
        lambda hass, verify_ssl=True: session,
    )

    async def _run() -> None:
        flow = FrigateStationConfigFlow()
        res = await flow.async_step_user(
            {
                "base_url": "http://frigate.example.local:5000",
                "token": "dummy-val",
                "operation_mode": "ui_bridge",
                "media_token_ttl_seconds": 180,
            }
        )
        assert res["type"] == "create_entry"

        hass = HomeAssistant()
        entry = ConfigEntry(entry_id="e-1", data=res["data"])
        assert await async_setup_entry(hass, entry) is True
        assert "e-1" in hass.data[DOMAIN]

        diag = await async_get_config_entry_diagnostics(hass, entry)
        assert diag["entry"]["data"]["token"] == "**REDACTED**"
        assert diag["frigate"]["camera_count"] == 4

        opt_flow = FrigateStationOptionsFlow(entry)
        opt_res = await opt_flow.async_step_init(
            {"operation_mode": "full", "media_token_ttl_seconds": 999, "verify_ssl": True}
        )
        assert opt_res["data"]["media_token_ttl_seconds"] == 300

        assert await async_unload_entry(hass, entry) is True
        assert "e-1" not in hass.data[DOMAIN]

    asyncio.run(_run())


class _FakeStreamContent:
    """Async chunked stream content stub that avoids full-buffer reads."""

    def __init__(self, chunks: list[bytes]) -> None:
        self._chunks = chunks
        self.iter_calls = 0

    async def iter_chunked(self, size: int):
        self.iter_calls += 1
        for chunk in self._chunks:
            yield chunk


class _FakeStreamingUpstreamResponse:
    """Fake aiohttp response counting read() calls to prove zero RAM buffering."""

    def __init__(
        self,
        *,
        status: int = 200,
        headers: dict[str, str] | None = None,
        chunks: list[bytes] | None = None,
    ) -> None:
        self.status = status
        self.headers = headers or {}
        self.content_type = self.headers.get("Content-Type", "application/octet-stream")
        self.content = _FakeStreamContent(chunks or [])
        self.read_calls = 0
        self.closed = False

    async def __aenter__(self) -> _FakeStreamingUpstreamResponse:
        return self

    async def __aexit__(self, *_args: Any) -> None:
        self.closed = True

    async def read(self) -> bytes:
        self.read_calls += 1
        return b"".join(self.content._chunks)


def test_signing_claims_upper_bound_and_non_amplifying() -> None:
    from custom_components.frigate_station.signing import MediaTokenSigner, SignedClaims

    signer = MediaTokenSigner(bytes(range(32)))
    now = 1_700_000_000.0
    path = "/api/frigate_station/media/exports/exp-1"

    exp, sig = signer.sign_path(path, "alice", ttl_seconds=120, now=now)
    claims = signer.verify_claims(path, "alice", exp, sig, now=now + 60)
    assert claims == SignedClaims(user_id="alice", exp=exp, path=path)

    # Upper-bound check rejects tokens signed for > MAX_MEDIA_TOKEN_TTL + leeway
    far_exp = int(now) + 400
    far_sig = signer._compute_signature(path, "alice", far_exp)
    assert signer.verify_claims(path, "alice", far_exp, far_sig, now=now) is None
    assert signer.verify(path, "alice", far_exp, far_sig, now=now) is False

    # Non-amplifying re-signing clamps to now + MAX_MEDIA_TOKEN_TTL
    clamped_exp, _ = signer.sign_path_with_exp(path, "alice", int(now) + 9999, now=now)
    assert clamped_exp == int(now) + 300

    with pytest.raises(ValueError):
        signer.sign_path_with_exp(path, "alice", int(now) - 10, now=now)


def test_models_export_and_disk_policy_cleanup() -> None:
    from custom_components.frigate_station.models import (
        CameraMetadata,
        FrigateEvent,
        FrigateExport,
        FrigateReview,
        FrigateStats,
        parse_export,
    )

    exp = parse_export(
        {
            "id": "exp_123",
            "camera": "cam_front",
            "name": "Doorbell Clip",
            "date": 1700000100.0,
            "video_path": "/media/frigate/exports/cam_front_1700000100.mp4",
            "thumb_path": "/media/frigate/exports/cam_front_1700000100.webp",
            "in_progress": False,
            "export_case": "delivery",
        }
    )
    assert isinstance(exp, FrigateExport)
    assert exp.filename == "cam_front_1700000100.mp4"
    assert exp.to_dict() == {
        "id": "exp_123",
        "camera": "cam_front",
        "name": "Doorbell Clip",
        "date": 1700000100.0,
        "in_progress": False,
        "export_case": "delivery",
    }

    # evaluate_disk_policy belongs exclusively on FrigateStats
    assert hasattr(FrigateStats, "evaluate_disk_policy")
    assert not hasattr(CameraMetadata, "evaluate_disk_policy")
    assert not hasattr(FrigateEvent, "evaluate_disk_policy")
    assert not hasattr(FrigateReview, "evaluate_disk_policy")


def test_validators_range_upstream_path_and_export_path() -> None:
    from custom_components.frigate_station.api import (
        FrigateValidationError,
        validate_export_video_path,
        validate_range_header,
        validate_upstream_path,
    )

    assert validate_range_header(None) is None
    assert validate_range_header("  ") is None
    assert validate_range_header("bytes=0-1023") == "bytes=0-1023"
    assert validate_range_header("bytes=1024-") == "bytes=1024-"
    assert validate_range_header("bytes=-512") == "bytes=-512"

    for bad_range in ("bytes=0-1,2-3", "bytes=500-100", "bytes=-0", "items=0-5", "bytes=abc"):
        with pytest.raises(FrigateValidationError):
            validate_range_header(bad_range)

    assert validate_upstream_path("/api/events/ev-1/clip.mp4") == "/api/events/ev-1/clip.mp4"
    assert validate_upstream_path("/exports/clip_1.mp4") == "/exports/clip_1.mp4"

    for bad_path in (
        "/etc/passwd",
        "/api/../secrets",
        "/api/%2e%2e/secrets",
        "/api/events/ev-1?extra=1",
        "/api/events/ev-1@evil.com",
        "/api/events/ev-1\\bad",
        "/api/events/ev\n1",
    ):
        with pytest.raises(FrigateValidationError):
            validate_upstream_path(bad_path)

    assert (
        validate_export_video_path("/media/frigate/exports/cam_123.mp4")
        == "cam_123.mp4"
    )
    for bad_export in (
        "/tmp/evil.mp4",
        "/media/frigate/exports/../evil.mp4",
        "/media/frigate/exports/evil.mkv",
    ):
        with pytest.raises(FrigateValidationError):
            validate_export_video_path(bad_export)


def test_api_open_media_stream_no_buffering_and_exports_cache() -> None:
    from custom_components.frigate_station.api import (
        FrigateApiClient,
        FrigateApiError,
        FrigateNotFoundError,
    )

    recorded_calls: list[dict[str, Any]] = []
    stream_resp = _FakeStreamingUpstreamResponse(
        status=206,
        headers={
            "Content-Type": "video/mp4",
            "Content-Length": "10",
            "Content-Range": "bytes 0-9/100",
            "Accept-Ranges": "bytes",
            "X-Internal-Secret": "must-be-stripped",
        },
        chunks=[b"01234", b"56789"],
    )
    not_found_resp = _FakeStreamingUpstreamResponse(status=404)
    redirect_resp = _FakeStreamingUpstreamResponse(status=302, headers={"Location": "http://169.254.169.254/"})
    exports_calls = 0

    class _StreamSession:
        def request(self, method: str, url: str, **kwargs: Any) -> Any:
            nonlocal exports_calls
            recorded_calls.append({"method": method, "url": url, "kwargs": kwargs})
            if url.endswith("/api/exports"):
                exports_calls += 1
                return _FakeResponse(
                    status=200,
                    json_data=[
                        {
                            "id": "exp-1",
                            "camera": "cam_front",
                            "name": "Test Export",
                            "date": 1700000000.0,
                            "video_path": "/media/frigate/exports/test_export.mp4",
                            "in_progress": False,
                        }
                    ],
                )
            if url.endswith("/missing.mp4"):
                return not_found_resp
            if url.endswith("/redirect.mp4"):
                return redirect_resp
            return stream_resp

    client = FrigateApiClient(_StreamSession(), "http://frigate.example.local:5000", token="tok")

    async def _run() -> None:
        async with client.async_open_media_stream(
            "/api/events/ev-1/clip.mp4",
            range_header="bytes=0-9",
        ) as stream:
            assert stream.status == 206
            assert stream.headers["Content-Range"] == "bytes 0-9/100"
            assert "X-Internal-Secret" not in stream.headers
            collected = [chunk async for chunk in stream.iter_chunks(5)]
            assert collected == [b"01234", b"56789"]

        assert stream_resp.read_calls == 0
        assert stream_resp.closed is True
        assert recorded_calls[0]["kwargs"]["allow_redirects"] is False
        assert recorded_calls[0]["kwargs"]["headers"]["Range"] == "bytes=0-9"

        with pytest.raises(FrigateNotFoundError):
            async with client.async_open_media_stream("/api/events/missing.mp4"):
                pass

        with pytest.raises(FrigateApiError):
            async with client.async_open_media_stream("/api/events/redirect.mp4"):
                pass

        # Export resolution uses 15s TTL cache
        exp1 = await client.async_resolve_export("exp-1")
        exp2 = await client.async_resolve_export("exp-1")
        assert exp1 is not None and exp1.filename == "test_export.mp4"
        assert exp2 == exp1
        assert exports_calls == 1

    asyncio.run(_run())


def test_views_clip_range_streaming_and_export_download_proxy() -> None:
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import FrigateApiClient
    from custom_components.frigate_station.coordinator import FrigateStationCoordinator
    from custom_components.frigate_station.models import parse_config_summary
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.views import (
        FrigateEventMediaView,
        FrigateExportDownloadView,
    )

    clip_206_resp = _FakeStreamingUpstreamResponse(
        status=206,
        headers={
            "Content-Type": "video/mp4",
            "Content-Length": "8",
            "Content-Range": "bytes 0-7/100",
            "Accept-Ranges": "bytes",
        },
        chunks=[b"ABCD", b"EFGH"],
    )
    clip_416_resp = _FakeStreamingUpstreamResponse(
        status=416,
        headers={"Content-Range": "bytes */100"},
    )
    clip_head_resp = _FakeStreamingUpstreamResponse(
        status=200,
        headers={"Content-Type": "video/mp4", "Content-Length": "100", "Accept-Ranges": "bytes"},
        chunks=[b"SHOULD_NOT_READ"],
    )
    export_206_resp = _FakeStreamingUpstreamResponse(
        status=206,
        headers={
            "Content-Type": "video/mp4",
            "Content-Length": "6",
            "Content-Range": "bytes 10-15/50",
            "Accept-Ranges": "bytes",
        },
        chunks=[b"EXP", b"123"],
    )

    class _ProxySession:
        def request(self, method: str, url: str, **kwargs: Any) -> Any:
            if url.endswith("/api/exports"):
                return _FakeResponse(
                    status=200,
                    json_data=[
                        {
                            "id": "exp-ready",
                            "camera": "cam_front",
                            "name": "Ready",
                            "video_path": "/media/frigate/exports/ready_clip.mp4",
                            "in_progress": False,
                        },
                        {
                            "id": "exp-busy",
                            "camera": "cam_front",
                            "name": "Busy",
                            "video_path": "/media/frigate/exports/busy_clip.mp4",
                            "in_progress": True,
                        },
                        {
                            "id": "exp-unsafe",
                            "camera": "cam_front",
                            "name": "Unsafe",
                            "video_path": "/etc/passwd",
                            "in_progress": False,
                        },
                    ],
                )
            if url.endswith("/exports/ready_clip.mp4"):
                return export_206_resp
            if method == "HEAD":
                return clip_head_resp
            if kwargs.get("headers", {}).get("Range") == "bytes=999-1000":
                return clip_416_resp
            return clip_206_resp

    client = FrigateApiClient(_ProxySession(), "http://frigate.example.local:5000")
    hass = HomeAssistant()
    coord = FrigateStationCoordinator(hass, client)
    coord.data = types.SimpleNamespace(
        config=parse_config_summary(MOCK_FRIGATE_CONFIG, version="0.18.2"),
        allowed_cameras=frozenset({"cam_front"}),
    )
    signer = MediaTokenSigner()
    hass.data[DOMAIN] = {
        "entry-1": FrigateStationRuntime(
            client=client,
            coordinator=coord,
            signer=signer,
            operation_mode="ui_bridge",
            media_token_ttl=180,
        )
    }

    ev_view = FrigateEventMediaView()
    exp_view = FrigateExportDownloadView()

    def _req(path: str, *, method: str = "GET", range_hdr: str | None = None, sig_override: str | None = None) -> Any:
        exp, sig = signer.sign_path(path, "alice")
        headers = {"Range": range_hdr} if range_hdr is not None else {}
        return types.SimpleNamespace(
            app={"hass": hass},
            path=path,
            method=method,
            headers=headers,
            query={"uid": "alice", "exp": str(exp), "sig": sig_override or sig},
        )

    async def _run() -> None:
        clip_path = "/api/frigate_station/media/event/ev-1/clip.mp4"

        # 206 Partial Content without read()
        r_206 = await ev_view.get(_req(clip_path, range_hdr="bytes=0-7"), "ev-1", "clip.mp4")
        assert r_206.status == 206
        assert r_206.headers["Content-Range"] == "bytes 0-7/100"
        assert r_206.headers["X-Content-Type-Options"] == "nosniff"
        assert r_206.written_chunks == [b"ABCD", b"EFGH"]
        assert clip_206_resp.read_calls == 0

        # 416 Range Not Satisfiable passthrough
        r_416 = await ev_view.get(_req(clip_path, range_hdr="bytes=999-1000"), "ev-1", "clip.mp4")
        assert r_416.status == 416
        assert r_416.headers["Content-Range"] == "bytes */100"

        # HEAD does not read body chunks
        r_head = await ev_view.head(_req(clip_path, method="HEAD"), "ev-1", "clip.mp4")
        assert r_head.status == 200
        assert r_head.headers["Content-Length"] == "100"
        assert r_head.written_chunks == []
        assert clip_head_resp.content.iter_calls == 0

        # Invalid multipart Range -> 400
        r_bad_range = await ev_view.get(_req(clip_path, range_hdr="bytes=0-1,2-3"), "ev-1", "clip.mp4")
        assert r_bad_range.status == 400

        # Export Download Proxy: 206 Range streaming + Content-Disposition
        exp_path = "/api/frigate_station/media/exports/exp-ready"
        r_exp = await exp_view.get(_req(exp_path, range_hdr="bytes=10-15"), "exp-ready")
        assert r_exp.status == 206
        assert r_exp.headers["Content-Disposition"] == 'attachment; filename="ready_clip.mp4"'
        assert r_exp.written_chunks == [b"EXP", b"123"]
        assert export_206_resp.read_calls == 0

        # Export in progress -> 409 Conflict
        r_busy = await exp_view.get(
            _req("/api/frigate_station/media/exports/exp-busy"), "exp-busy"
        )
        assert r_busy.status == 409

        # Export not found -> 404
        r_missing = await exp_view.get(
            _req("/api/frigate_station/media/exports/exp-none"), "exp-none"
        )
        assert r_missing.status == 404

        # Export unsafe upstream video_path -> 502
        r_unsafe = await exp_view.get(
            _req("/api/frigate_station/media/exports/exp-unsafe"), "exp-unsafe"
        )
        assert r_unsafe.status == 502

        # Export invalid ID -> 400, bad HMAC -> 403
        r_bad_id = await exp_view.get(
            _req("/api/frigate_station/media/exports/bad..id"), "bad..id"
        )
        assert r_bad_id.status == 400
        r_bad_sig = await exp_view.get(_req(exp_path, sig_override="tampered"), "exp-ready")
        assert r_bad_sig.status == 403

    asyncio.run(_run())


def test_vod_validators_and_bounded_text_fetch() -> None:
    from custom_components.frigate_station.api import (
        FrigateApiClient,
        FrigatePayloadTooLargeError,
        FrigateValidationError,
        validate_vod_asset,
        validate_vod_window,
    )

    assert validate_vod_window("1700000000", "1700003600") == (1700000000, 1700003600)
    for bad_s, bad_e in (
        ("0", "100"),
        ("100", "100"),
        ("200", "100"),
        ("nan", "100"),
        ("100", "inf"),
        ("1700000000", str(1700000000 + 8 * 86400)),
    ):
        with pytest.raises(FrigateValidationError):
            validate_vod_window(bad_s, bad_e)

    assert validate_vod_asset("master.m3u8") == ("master.m3u8", "playlist")
    assert validate_vod_asset("index-f1-v1.m3u8") == ("index-f1-v1.m3u8", "playlist")
    assert validate_vod_asset("init-f1-v1.mp4") == ("init-f1-v1.mp4", "segment")
    assert validate_vod_asset("seg-12-f1-v1.m4s") == ("seg-12-f1-v1.m4s", "segment")
    for bad_asset in (
        "../secret.m3u8",
        "http://evil.com/seg-1.m4s",
        "seg-1.m4s?token=x",
        "unknown.bin",
    ):
        with pytest.raises(FrigateValidationError):
            validate_vod_asset(bad_asset)

    ok_resp = _FakeStreamingUpstreamResponse(
        status=200,
        headers={"Content-Type": "application/vnd.apple.mpegurl"},
        chunks=[b"#EXTM3U\n", b"index-f1.m3u8\n"],
    )
    big_resp = _FakeStreamingUpstreamResponse(
        status=200,
        headers={"Content-Type": "application/vnd.apple.mpegurl"},
        chunks=[b"A" * 64, b"B" * 64],
    )

    class _TextSession:
        def request(self, method: str, url: str, **kwargs: Any) -> Any:
            return big_resp if "big" in url else ok_resp

    client = FrigateApiClient(_TextSession(), "http://frigate.example.local:5000")

    async def _run() -> None:
        text, ct = await client.async_fetch_text_bounded("/vod/cam/start/1/end/2/master.m3u8")
        assert text == "#EXTM3U\nindex-f1.m3u8\n"
        assert ct == "application/vnd.apple.mpegurl"

        with pytest.raises(FrigatePayloadTooLargeError):
            await client.async_fetch_text_bounded("/vod/big/start/1/end/2/master.m3u8", max_bytes=80)

    asyncio.run(_run())


def test_vod_hls_proxy_rewriting_range_and_security() -> None:
    from urllib.parse import parse_qs, urlparse

    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import FrigateApiClient
    from custom_components.frigate_station.coordinator import FrigateStationCoordinator
    from custom_components.frigate_station.models import parse_config_summary
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.views import FrigateVodProxyView, rewrite_hls_playlist

    signer = MediaTokenSigner(b"vod-secret-key-at-least-32-bytes!!")
    now = 1_700_000_000.0
    parent_exp, _ = signer.sign_path(
        "/api/frigate_station/vod/cam_front/1700000000/1700000600/index-f1.m3u8",
        "alice",
        ttl_seconds=120,
        now=now,
    )
    sample_playlist = (
        "#EXTM3U\n"
        "#EXT-X-VERSION:7\n"
        '#EXT-X-MAP:URI="init-f1-v1.mp4"\n'
        "#EXTINF:6.000,\n"
        "seg-1-f1-v1.m4s\n"
    )
    rewritten = rewrite_hls_playlist(
        sample_playlist,
        base_proxy_prefix="/api/frigate_station/vod/cam_front/1700000000/1700000600",
        signer=signer,
        user_id="alice",
        exp=parent_exp,
        now=now,
    )
    lines = rewritten.splitlines()
    assert lines[2].startswith('#EXT-X-MAP:URI="/api/frigate_station/vod/cam_front/1700000000/1700000600/init-f1-v1.mp4?')
    seg_parsed = urlparse(lines[4])
    seg_q = parse_qs(seg_parsed.query)
    assert seg_q["exp"][0] == str(parent_exp)  # Non-amplifying: never exceeds parent exp
    assert signer.verify(seg_parsed.path, seg_q["uid"][0], seg_q["exp"][0], seg_q["sig"][0], now=now)

    # View integration tests
    playlist_resp = _FakeStreamingUpstreamResponse(
        status=200,
        headers={"Content-Type": "application/vnd.apple.mpegurl"},
        chunks=[sample_playlist.encode("utf-8")],
    )
    injected_resp = _FakeStreamingUpstreamResponse(
        status=200,
        headers={"Content-Type": "application/vnd.apple.mpegurl"},
        chunks=[b"#EXTM3U\nhttps://evil.example/steal.m4s\n"],
    )
    seg_206_resp = _FakeStreamingUpstreamResponse(
        status=206,
        headers={
            "Content-Type": "video/iso.segment",
            "Content-Length": "4",
            "Content-Range": "bytes 0-3/16",
            "Accept-Ranges": "bytes",
        },
        chunks=[b"SEG1"],
    )

    class _VodSession:
        def request(self, method: str, url: str, **kwargs: Any) -> Any:
            if url.endswith("/master.m3u8"):
                return injected_resp
            if url.endswith("/index-f1.m3u8"):
                return playlist_resp
            return seg_206_resp

    client = FrigateApiClient(_VodSession(), "http://frigate.example.local:5000")
    hass = HomeAssistant()
    coord = FrigateStationCoordinator(hass, client)
    coord.data = types.SimpleNamespace(
        config=parse_config_summary(MOCK_FRIGATE_CONFIG, version="0.18.2"),
        allowed_cameras=frozenset({"cam_front"}),
    )
    hass.data[DOMAIN] = {
        "entry-1": FrigateStationRuntime(
            client=client,
            coordinator=coord,
            signer=signer,
            operation_mode="ui_bridge",
            media_token_ttl=180,
        )
    }

    vod_view = FrigateVodProxyView()

    def _vod_req(path: str, *, method: str = "GET", range_hdr: str | None = None, sig_override: str | None = None) -> Any:
        exp, sig = signer.sign_path(path, "alice")
        headers = {"Range": range_hdr} if range_hdr is not None else {}
        return types.SimpleNamespace(
            app={"hass": hass},
            path=path,
            method=method,
            headers=headers,
            query={"uid": "alice", "exp": str(exp), "sig": sig_override or sig},
        )

    async def _run() -> None:
        base = "/api/frigate_station/vod/cam_front/1700000000/1700000600"

        # Playlist GET returns rewritten m3u8 with no-store
        r_pl = await vod_view.get(_vod_req(f"{base}/index-f1.m3u8"), "cam_front", "1700000000", "1700000600", "index-f1.m3u8")
        assert r_pl.status == 200
        assert r_pl.content_type == "application/vnd.apple.mpegurl"
        assert r_pl.headers["Cache-Control"] == "private, no-store"
        assert "seg-1-f1-v1.m4s?uid=alice" in (r_pl.text or "")

        # Injected external URI in upstream playlist fails closed with 502
        r_inj = await vod_view.get(_vod_req(f"{base}/master.m3u8"), "cam_front", "1700000000", "1700000600", "master.m3u8")
        assert r_inj.status == 502

        # Segment Range 206 streaming without read()
        r_seg = await vod_view.get(
            _vod_req(f"{base}/seg-1-f1-v1.m4s", range_hdr="bytes=0-3"),
            "cam_front",
            "1700000000",
            "1700000600",
            "seg-1-f1-v1.m4s",
        )
        assert r_seg.status == 206
        assert r_seg.written_chunks == [b"SEG1"]
        assert seg_206_resp.read_calls == 0

        # Invalid sig -> 403; unknown camera -> 404; invalid window -> 400; unsafe asset -> 404
        assert (await vod_view.get(_vod_req(f"{base}/index-f1.m3u8", sig_override="bad"), "cam_front", "1700000000", "1700000600", "index-f1.m3u8")).status == 403
        assert (await vod_view.get(_vod_req("/api/frigate_station/vod/roguecam/1700000000/1700000600/index-f1.m3u8"), "roguecam", "1700000000", "1700000600", "index-f1.m3u8")).status == 404
        assert (await vod_view.get(_vod_req("/api/frigate_station/vod/cam_front/200/100/index-f1.m3u8"), "cam_front", "200", "100", "index-f1.m3u8")).status == 400
        assert (await vod_view.get(_vod_req(f"{base}/evil.txt"), "cam_front", "1700000000", "1700000600", "evil.txt")).status == 404

    asyncio.run(_run())


def test_go2rtc_stream_validation_and_api_client() -> None:

    from custom_components.frigate_station.api import (
        FrigateApiClient,
        FrigateApiError,
        FrigateNotFoundError,
        FrigatePayloadTooLargeError,
        FrigateValidationError,
        validate_go2rtc_stream,
    )
    from custom_components.frigate_station.const import MAX_SDP_BYTES, MAX_WS_MESSAGE_BYTES, WS_HEARTBEAT_SECONDS
    from custom_components.frigate_station.coordinator import FrigateStationData
    from custom_components.frigate_station.models import parse_config_summary

    cfg = parse_config_summary(
        {
            "version": "0.18.2",
            "cameras": {"cam_front": {"enabled": True}},
            "go2rtc": {"streams": {"cam_front": {}, "cam_front_sub": {}}},
        },
        version="0.18.2",
    )
    data = FrigateStationData(config=cfg)
    assert data.allowed_go2rtc_streams == frozenset({"cam_front", "cam_front_sub"})
    assert validate_go2rtc_stream("cam_front_sub", allowed_streams=data.allowed_go2rtc_streams) == "cam_front_sub"
    with pytest.raises(FrigateValidationError):
        validate_go2rtc_stream("../secret", allowed_streams=data.allowed_go2rtc_streams)
    with pytest.raises(FrigateValidationError):
        validate_go2rtc_stream("unknown_stream", allowed_streams=data.allowed_go2rtc_streams)

    cfg_birdseye = parse_config_summary(
        {
            "version": "0.18.2",
            "cameras": {"cam_front": {"enabled": True}},
            "go2rtc": {"streams": {"cam_front": {}}},
            "birdseye": {"enabled": True, "restream": True, "mode": "objects"},
        },
        version="0.18.2",
    )
    data_birdseye = FrigateStationData(config=cfg_birdseye)
    assert "birdseye" in data_birdseye.allowed_go2rtc_streams
    assert validate_go2rtc_stream("birdseye", allowed_streams=data_birdseye.allowed_go2rtc_streams) == "birdseye"

    class _OfferResponse:
        def __init__(self, status: int, body: bytes, ct: str = "application/sdp") -> None:
            self.status = status
            self.headers = {"Content-Type": ct}
            self._body = body
            self.content = self

        async def iter_chunked(self, size: int) -> Any:
            for i in range(0, len(self._body), size):
                yield self._body[i : i + size]

        async def __aenter__(self) -> _OfferResponse:
            return self

        async def __aexit__(self, *args: Any) -> None:
            return None

    class _FakeUpstreamWs:
        def __init__(self) -> None:
            self.closed = False

        async def close(self) -> None:
            self.closed = True

        async def __aenter__(self) -> _FakeUpstreamWs:
            return self

        async def __aexit__(self, *args: Any) -> None:
            await self.close()

    class _Go2RtcSession:
        def __init__(self) -> None:
            self.post_calls: list[dict[str, Any]] = []
            self.ws_calls: list[dict[str, Any]] = []
            self.next_resp = _OfferResponse(201, b"v=0\r\ns=answer\r\n", "application/sdp")
            self.ws_obj = _FakeUpstreamWs()

        def request(self, method: str, url: str, **kwargs: Any) -> Any:
            self.post_calls.append({"method": method, "url": url, **kwargs})
            return self.next_resp

        def ws_connect(self, url: str, **kwargs: Any) -> Any:
            self.ws_calls.append({"url": url, **kwargs})
            return self.ws_obj

    session = _Go2RtcSession()
    client = FrigateApiClient(session, "https://frigate.internal:5000", token="dummy-val")

    async def _run() -> None:
        ans, ct, status = await client.async_go2rtc_webrtc_offer(
            "cam_front_sub",
            b"v=0\r\ns=offer\r\n",
            content_type="application/sdp; charset=utf-8",
        )
        assert status == 201
        assert ct == "application/sdp"
        assert ans == b"v=0\r\ns=answer\r\n"
        call = session.post_calls[-1]
        assert call["url"] == "https://frigate.internal:5000/api/go2rtc/webrtc"
        assert call["params"] == {"src": "cam_front_sub"}
        assert call["allow_redirects"] is False
        assert call["headers"]["Authorization"] == "Bearer dummy-val"
        assert call["headers"]["Content-Type"] == "application/sdp"

        with pytest.raises(FrigatePayloadTooLargeError):
            await client.async_go2rtc_webrtc_offer(
                "cam_front", b"v=0\n" + b"x" * MAX_SDP_BYTES, content_type="application/sdp"
            )

        session.next_resp = _OfferResponse(200, b"v=0\n" + b"y" * MAX_SDP_BYTES)
        with pytest.raises(FrigatePayloadTooLargeError):
            await client.async_go2rtc_webrtc_offer("cam_front", b"v=0\n", content_type="application/sdp")

        session.next_resp = _OfferResponse(302, b"")
        with pytest.raises(FrigateApiError):
            await client.async_go2rtc_webrtc_offer("cam_front", b"v=0\n", content_type="application/sdp")

        session.next_resp = _OfferResponse(404, b"")
        with pytest.raises(FrigateNotFoundError):
            await client.async_go2rtc_webrtc_offer("cam_front", b"v=0\n", content_type="application/sdp")

        async with client.async_open_go2rtc_ws("mse", "cam_front_sub") as ws:
            assert ws is session.ws_obj
            assert not ws.closed
        assert session.ws_obj.closed
        ws_call = session.ws_calls[-1]
        assert ws_call["url"] == "wss://frigate.internal:5000/live/mse/api/ws"
        assert ws_call["params"] == {"src": "cam_front_sub"}
        assert ws_call["heartbeat"] == WS_HEARTBEAT_SECONDS
        assert ws_call["max_msg_size"] == MAX_WS_MESSAGE_BYTES
        assert ws_call["headers"] == {"Authorization": "Bearer dummy-val"}

        with pytest.raises(FrigateValidationError):
            async with client.async_open_go2rtc_ws("rtsp", "cam_front"):  # type: ignore[arg-type]
                pass

    asyncio.run(_run())


def test_go2rtc_webrtc_http_and_ws_relay_views() -> None:
    import aiohttp
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import FrigateConnectionError
    from custom_components.frigate_station.const import MAX_SDP_BYTES
    from custom_components.frigate_station.coordinator import FrigateStationCoordinator, FrigateStationData
    from custom_components.frigate_station.models import parse_config_summary
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.views import (
        FrigateGo2RtcMseWsView,
        FrigateGo2RtcWebRtcView,
        FrigateGo2RtcWebRtcWsView,
        async_register_views,
    )

    signer = MediaTokenSigner(b"go2rtc-secret-key-at-least-32-bytes")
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

    class _MockClient:
        def __init__(self) -> None:
            self.fail_ws = False
            self.last_upstream_ws: _FakeWsStream | None = None
            self.upstream_queue: asyncio.Queue[Any] | None = None

        async def async_go2rtc_webrtc_offer(
            self, stream: str, payload: bytes, *, content_type: str
        ) -> tuple[bytes, str, int]:
            if content_type == "application/json":
                return b'{"type":"answer","sdp":"v=0\\r\\n"}', "application/json", 200
            return b"v=0\r\ns=ans\r\n", "application/sdp", 201

        def async_open_go2rtc_ws(self, mode: str, stream: str) -> Any:
            parent = self

            class _Ctx:
                async def __aenter__(self) -> _FakeWsStream:
                    if parent.fail_ws:
                        raise FrigateConnectionError("upstream go2rtc down (192.0.2.209)")
                    assert parent.upstream_queue is not None
                    parent.last_upstream_ws = _FakeWsStream(parent.upstream_queue)
                    return parent.last_upstream_ws

                async def __aexit__(self, *args: Any) -> None:
                    if parent.last_upstream_ws is not None:
                        await parent.last_upstream_ws.close()

            return _Ctx()

    client = _MockClient()
    hass = HomeAssistant()
    coord = FrigateStationCoordinator(hass, client)  # type: ignore[arg-type]
    coord.data = FrigateStationData(config=cfg)
    hass.data[DOMAIN] = {
        "entry-1": FrigateStationRuntime(
            client=client,  # type: ignore[arg-type]
            coordinator=coord,
            signer=signer,
            operation_mode="ui_bridge",
            media_token_ttl=180,
        )
    }

    webrtc_view = FrigateGo2RtcWebRtcView()
    webrtc_ws_view = FrigateGo2RtcWebRtcWsView()
    mse_ws_view = FrigateGo2RtcMseWsView()
    assert webrtc_view.requires_auth is True
    assert webrtc_ws_view.requires_auth is False
    assert mse_ws_view.requires_auth is False

    def _post_req(body: bytes, ct: str = "application/sdp") -> Any:
        class _Content:
            async def iter_chunked(self, size: int) -> Any:
                for i in range(0, len(body), max(1, size)):
                    yield body[i : i + max(1, size)]

        return types.SimpleNamespace(
            app={"hass": hass},
            headers={"Content-Type": ct},
            content=_Content(),
        )

    def _ws_req(path: str, *, sig_override: str | None = None, incoming: Any = ()) -> Any:
        exp, sig = signer.sign_path(path, "alice")
        return types.SimpleNamespace(
            app={"hass": hass},
            path=path,
            query={"uid": "alice", "exp": str(exp), "sig": sig_override or sig},
            _ws_incoming=incoming,
        )

    async def _run() -> None:
        # HTTP WebRTC offer (SDP & JSON)
        r_sdp = await webrtc_view.post(_post_req(b"v=0\r\ns=offer\r\n", "application/sdp"), "cam_front_sub")
        assert r_sdp.status == 201
        assert r_sdp.headers["Cache-Control"] == "no-store"
        assert r_sdp.body == b"v=0\r\ns=ans\r\n"

        r_json = await webrtc_view.post(_post_req(b'{"type":"offer","sdp":"v=0\\r\\n"}', "application/json"), "cam_front")
        assert r_json.status == 200
        assert r_json.content_type == "application/json"

        # Security/Validation checks on HTTP WebRTC view
        assert (await webrtc_view.post(_post_req(b"v=0\r\n"), "rogue_stream")).status == 404
        assert (await webrtc_view.post(_post_req(b"../bad"), "../bad")).status == 404
        assert (await webrtc_view.post(_post_req(b"v=0\r\n" + b"a" * MAX_SDP_BYTES), "cam_front")).status == 413
        assert (await webrtc_view.post(_post_req(b"not-sdp", "application/sdp"), "cam_front")).status == 400
        assert (await webrtc_view.post(_post_req(b"{bad-json", "application/json"), "cam_front")).status == 400
        assert (await webrtc_view.post(_post_req(b"v=0\r\n", "text/plain"), "cam_front")).status == 400

        # WS auth & allowlist checks
        assert (await webrtc_ws_view.get(_ws_req("/api/frigate_station/webrtc/cam_front/ws", sig_override="bad"), "cam_front")).status == 403
        assert (await mse_ws_view.get(_ws_req("/api/frigate_station/mse/rogue/ws"), "rogue")).status == 404

        # Upstream WS failure before prepare returns sanitized 502
        client.fail_ws = True
        r_502 = await mse_ws_view.get(_ws_req("/api/frigate_station/mse/cam_front_sub/ws"), "cam_front_sub")
        assert r_502.status == 502
        assert "192.0.2.209" not in (r_502.text or "")
        client.fail_ws = False

        # Bidirectional WS relay (TEXT + BINARY) and deterministic close
        client_q: asyncio.Queue[Any] = asyncio.Queue()
        upstream_q: asyncio.Queue[Any] = asyncio.Queue()
        client.upstream_queue = upstream_q

        await client_q.put(types.SimpleNamespace(type=aiohttp.WSMsgType.TEXT, data='{"type":"webrtc/offer"}'))
        await upstream_q.put(types.SimpleNamespace(type=aiohttp.WSMsgType.TEXT, data='{"type":"webrtc/answer"}'))
        await upstream_q.put(types.SimpleNamespace(type=aiohttp.WSMsgType.BINARY, data=b"\x00\x01fMP4"))

        async def _close_soon() -> None:
            await asyncio.sleep(0.02)
            await upstream_q.put(types.SimpleNamespace(type=aiohttp.WSMsgType.CLOSE, data=None))

        closer = asyncio.create_task(_close_soon())
        ws_resp = await mse_ws_view.get(
            _ws_req(
                "/api/frigate_station/mse/cam_front_sub/ws",
                incoming=_FakeWsStream(client_q),
            ),
            "cam_front_sub",
        )
        await closer

        assert ws_resp.prepared is True
        assert ws_resp.closed is True
        assert client.last_upstream_ws is not None
        assert client.last_upstream_ws.closed is True
        assert client.last_upstream_ws.sent_text == ['{"type":"webrtc/offer"}']
        assert ws_resp.sent_text == ['{"type":"webrtc/answer"}']
        assert ws_resp.sent_bytes == [b"\x00\x01fMP4"]

    asyncio.run(_run())

    hass.http.register_view = MagicMock()
    async_register_views(hass)
    assert hass.http.register_view.call_count == 7


def test_ws_api_exports_vod_stream_commands_and_registration() -> None:
    from urllib.parse import parse_qs, urlparse

    from homeassistant.components import websocket_api as ha_ws
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.coordinator import FrigateStationCoordinator, FrigateStationData
    from custom_components.frigate_station.models import FrigateExport, parse_config_summary
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.ws_api import (
        async_register_ws_commands,
        ws_exports_list,
        ws_recordings_segments,
        ws_stream_urls,
        ws_stream_webrtc_offer,
        ws_vod_url,
    )

    signer = MediaTokenSigner(b"ws-secret-key-at-least-32-bytes-long")
    cfg = parse_config_summary(
        {
            "version": "0.18.2",
            "cameras": {"cam_front": {"enabled": True}, "cam_carport": {"enabled": True}},
            "go2rtc": {"streams": {"cam_front": {}, "cam_front_sub": {}}},
        },
        version="0.18.2",
    )

    client = MagicMock()
    client.async_get_exports = AsyncMock(
        return_value=[
            FrigateExport(
                export_id="exp_1",
                camera="cam_front",
                name="Front clip",
                date=1700000100.0,
                video_path="/media/frigate/exports/front.mp4",
                in_progress=False,
            ),
            FrigateExport(
                export_id="exp_2",
                camera="cam_carport",
                name="Carport clip",
                date=1700000200.0,
                video_path="/media/frigate/exports/carport.mp4",
                in_progress=False,
            ),
        ]
    )
    client.async_get_recording_segments = AsyncMock(return_value=[{"id": "s1"}])
    client.async_go2rtc_webrtc_offer = AsyncMock(
        return_value=(b'{"type":"answer","sdp":"v=0\\r\\ns=ans\\r\\n"}', "application/json", 200)
    )

    hass = HomeAssistant()
    coord = FrigateStationCoordinator(hass, client)
    coord.data = FrigateStationData(config=cfg)
    hass.data[DOMAIN] = {
        "entry-1": FrigateStationRuntime(
            client=client,
            coordinator=coord,
            signer=signer,
            operation_mode="ui_bridge",
            media_token_ttl=180,
        )
    }

    conn = ActiveConnection("alice")
    unauth_conn = ActiveConnection("alice")
    unauth_conn.user = None

    async def _run() -> None:
        # Unauthenticated fail-closed checks
        for idx, (fn, msg) in enumerate(
            (
                (ws_exports_list, {"id": 1, "type": f"{DOMAIN}/exports/list"}),
                (ws_vod_url, {"id": 2, "type": f"{DOMAIN}/vod/url", "camera": "cam_front", "start": 100, "end": 200}),
                (ws_stream_urls, {"id": 3, "type": f"{DOMAIN}/stream/urls", "stream": "cam_front_sub"}),
                (ws_stream_webrtc_offer, {"id": 4, "type": f"{DOMAIN}/stream/webrtc_offer", "stream": "cam_front_sub", "sdp": "v=0\r\n"}),
            )
        ):
            await fn(hass, unauth_conn, msg)
            assert unauth_conn.errors[idx][1] == "unauthorized"

        # exports/list with camera filter
        await ws_exports_list(hass, conn, {"id": 10, "type": f"{DOMAIN}/exports/list", "camera": "cam_front"})
        exports_res = conn.results[-1][1]["exports"]
        assert len(exports_res) == 1
        assert exports_res[0]["id"] == "exp_1"
        dl_parsed = urlparse(exports_res[0]["download_url"])
        dl_q = parse_qs(dl_parsed.query)
        assert signer.verify(dl_parsed.path, dl_q["uid"][0], dl_q["exp"][0], dl_q["sig"][0])

        # vod/url
        await ws_vod_url(
            hass,
            conn,
            {"id": 11, "type": f"{DOMAIN}/vod/url", "camera": "cam_front", "start": 1700000000, "end": 1700000600},
        )
        vod_res = conn.results[-1][1]
        m_parsed = urlparse(vod_res["master_url"])
        m_q = parse_qs(m_parsed.query)
        assert m_parsed.path == "/api/frigate_station/vod/cam_front/1700000000/1700000600/master.m3u8"
        assert signer.verify(m_parsed.path, m_q["uid"][0], m_q["exp"][0], m_q["sig"][0])

        # stream/urls
        await ws_stream_urls(hass, conn, {"id": 12, "type": f"{DOMAIN}/stream/urls", "stream": "cam_front_sub"})
        stream_res = conn.results[-1][1]
        assert stream_res["webrtc_http_url"] == "/api/frigate_station/webrtc/cam_front_sub"
        ws_parsed = urlparse(stream_res["mse_ws_url"])
        ws_q = parse_qs(ws_parsed.query)
        assert ws_parsed.path == "/api/frigate_station/mse/cam_front_sub/ws"
        assert signer.verify(ws_parsed.path, ws_q["uid"][0], ws_q["exp"][0], ws_q["sig"][0])

        # stream/webrtc_offer
        await ws_stream_webrtc_offer(
            hass,
            conn,
            {"id": 13, "type": f"{DOMAIN}/stream/webrtc_offer", "stream": "cam_front_sub", "sdp": "v=0\r\ns=offer\r\n"},
        )
        offer_res = conn.results[-1][1]
        assert offer_res == {"stream": "cam_front_sub", "sdp": "v=0\r\ns=ans\r\n", "type": "answer"}

        # Invalid SDP fails with invalid_input
        await ws_stream_webrtc_offer(
            hass,
            conn,
            {"id": 14, "type": f"{DOMAIN}/stream/webrtc_offer", "stream": "cam_front_sub", "sdp": "invalid"},
        )
        assert conn.errors[-1][1] == "invalid_input"

        # recordings/segments includes signed vod_url
        await ws_recordings_segments(
            hass,
            conn,
            {"id": 15, "type": f"{DOMAIN}/recordings/segments", "camera": "cam_front", "after": 1700000000, "before": 1700000600},
        )
        rec_res = conn.results[-1][1]
        assert "vod_url" in rec_res
        rec_parsed = urlparse(rec_res["vod_url"])
        assert rec_parsed.path == "/api/frigate_station/vod/cam_front/1700000000/1700000600/master.m3u8"

    asyncio.run(_run())

    ha_ws.async_register_command.reset_mock()
    async_register_ws_commands(hass)
    assert ha_ws.async_register_command.call_count == 20


def test_mqtt_bridge_dispatch_coalescing_throttle_and_latency() -> None:
    import json
    import time
    from urllib.parse import parse_qs, urlparse

    from homeassistant.components import mqtt, websocket_api
    from homeassistant.core import HomeAssistant
    from homeassistant.helpers import dispatcher as ha_dispatcher

    from custom_components.frigate_station.api import FrigateApiClient
    from custom_components.frigate_station.coordinator import FrigateStationCoordinator, FrigateStationData
    from custom_components.frigate_station.models import parse_config_summary, parse_stats
    from custom_components.frigate_station.mqtt_bridge import (
        FrigateEventDispatcher,
        FrigateMqttBridge,
        SubscriptionFilter,
    )
    from custom_components.frigate_station.signing import MediaTokenSigner

    mqtt.test_broker.clear()
    mqtt.test_unsub_calls.clear()
    mqtt.async_publish.reset_mock()
    ha_dispatcher.recorded_signals.clear()

    hass = HomeAssistant()
    hass.config.components.add("mqtt")
    client = FrigateApiClient(MagicMock(), "http://frigate.example.local:5000")
    coord = FrigateStationCoordinator(hass, client)
    coord.async_set_updated_data(
        FrigateStationData(
            config=parse_config_summary(MOCK_FRIGATE_CONFIG, version="0.18.2"),
            stats=parse_stats(MOCK_FRIGATE_STATS),
        )
    )
    signer = MediaTokenSigner(b"mqtt-bridge-secret-key-at-least-32-bytes!")
    dispatcher = FrigateEventDispatcher(
        hass, "entry-1", signer, operation_mode="full", media_token_ttl=180
    )
    bridge = FrigateMqttBridge(
        hass,
        "entry-1",
        "frigate",
        coord,
        dispatcher,
        coalesce_seconds=0.04,
        audio_throttle_seconds=0.5,
    )

    conn_alice = websocket_api.ActiveConnection("alice", is_admin=True)
    conn_bob = websocket_api.ActiveConnection("bob", is_admin=False)
    dispatcher.add_subscription(
        conn_alice,
        1,
        "alice",
        SubscriptionFilter(
            channels=frozenset({"events", "reviews", "tracked_objects", "stats", "camera_state", "availability"})
        ),
    )
    dispatcher.add_subscription(
        conn_bob,
        2,
        "bob",
        SubscriptionFilter(channels=frozenset({"events"}), cameras=frozenset({"cam_front"})),
    )

    async def _run() -> None:
        started = await bridge.async_start()
        assert started is True
        assert bridge.is_connected is True
        assert len(mqtt.test_broker) == 10
        assert "frigate/#" not in mqtt.test_broker

        # 1. Immediate dispatch + latency < 200ms + per-user HMAC isolation
        t0 = time.perf_counter()
        cb_events = mqtt.test_broker["frigate/events"][0]
        cb_events(
            types.SimpleNamespace(
                topic="frigate/events",
                payload=json.dumps(
                    {
                        "type": "new",
                        "after": {
                            "id": "evt-live-1",
                            "camera": "cam_front",
                            "label": "person",
                            "start_time": 1700000100.0,
                            "has_snapshot": True,
                            "has_clip": True,
                            "zones": ["einfahrt"],
                        },
                    }
                ),
            )
        )
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        assert elapsed_ms < 200.0
        assert len(conn_alice.sent_messages) == 1
        assert len(conn_bob.sent_messages) == 1

        alice_url = urlparse(conn_alice.sent_messages[0]["event"]["payload"]["thumbnail_url"])
        bob_url = urlparse(conn_bob.sent_messages[0]["event"]["payload"]["thumbnail_url"])
        assert parse_qs(alice_url.query)["uid"][0] == "alice"
        assert parse_qs(bob_url.query)["uid"][0] == "bob"
        assert parse_qs(alice_url.query)["sig"][0] != parse_qs(bob_url.query)["sig"][0]

        # 2. Update coalescing (2 rapid updates -> 1 trailing-edge push)
        for idx in range(2):
            cb_events(
                types.SimpleNamespace(
                    topic="frigate/events",
                    payload=json.dumps(
                        {
                            "type": "update",
                            "after": {
                                "id": "evt-live-1",
                                "camera": "cam_front",
                                "label": "person",
                                "score": 0.8 + idx * 0.1,
                                "start_time": 1700000100.0,
                            },
                        }
                    ),
                )
            )
        assert len(conn_alice.sent_messages) == 1  # Not yet flushed
        await asyncio.sleep(0.08)
        assert len(conn_alice.sent_messages) == 2

        # 3. Reviews, tracked_object_update, stats, available, camera state, motion, audio throttle, active
        mqtt.test_broker["frigate/reviews"][0](
            types.SimpleNamespace(
                topic="frigate/reviews",
                payload=json.dumps({"type": "new", "after": {"id": "rev-live-1", "camera": "cam_front", "severity": "alert"}}),
            )
        )
        mqtt.test_broker["frigate/tracked_object_update"][0](
            types.SimpleNamespace(
                topic="frigate/tracked_object_update",
                payload=json.dumps({"type": "face", "id": "evt-live-1", "camera": "cam_front", "name": "Alice"}),
            )
        )
        mqtt.test_broker["frigate/stats"][0](
            types.SimpleNamespace(topic="frigate/stats", payload=json.dumps(MOCK_FRIGATE_STATS))
        )
        mqtt.test_broker["frigate/available"][0](
            types.SimpleNamespace(topic="frigate/available", payload="online")
        )
        assert bridge.frigate_online is True

        mqtt.test_broker["frigate/+/+/state"][0](
            types.SimpleNamespace(topic="frigate/cam_front/detect/state", payload="OFF")
        )
        assert coord.data.config.cameras["cam_front"].detect_enabled is False

        mqtt.test_broker["frigate/+/motion"][0](
            types.SimpleNamespace(topic="frigate/cam_front/motion", payload="ON")
        )
        mqtt.test_broker["frigate/+/motion"][0](
            types.SimpleNamespace(topic="frigate/cam_front/motion", payload="ON")
        )  # duplicate suppressed

        # Audio 1Hz throttle
        cb_audio = mqtt.test_broker["frigate/+/audio/dBFS"][0]
        cb_audio(types.SimpleNamespace(topic="frigate/cam_front/audio/dBFS", payload="-42.5"))
        cb_audio(types.SimpleNamespace(topic="frigate/cam_front/audio/dBFS", payload="-40.0"))

        mqtt.test_broker["frigate/+/+/active"][0](
            types.SimpleNamespace(topic="frigate/cam_front/person/active", payload="2")
        )

        # Oversized & malformed payloads rejected safely
        cb_events(types.SimpleNamespace(topic="frigate/events", payload="x" * (524_289)))
        cb_events(types.SimpleNamespace(topic="frigate/events", payload="{bad json"))
        assert bridge.rejected_oversized == 1
        assert bridge.rejected_malformed == 1

        # Coexistence guarantee: mqtt_bridge NEVER publishes
        assert mqtt.async_publish.call_count == 0
        # Full mode dispatches HA signals
        assert len(ha_dispatcher.recorded_signals) >= 5

        await bridge.async_stop()
        assert bridge.is_connected is False
        assert len(mqtt.test_unsub_calls) == 10

    asyncio.run(_run())


def test_mqtt_bridge_graceful_degradation_without_mqtt() -> None:
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station.api import FrigateApiClient
    from custom_components.frigate_station.coordinator import FrigateStationCoordinator
    from custom_components.frigate_station.mqtt_bridge import (
        FrigateEventDispatcher,
        FrigateMqttBridge,
    )
    from custom_components.frigate_station.signing import MediaTokenSigner

    hass = HomeAssistant()
    # "mqtt" is NOT in hass.config.components
    client = FrigateApiClient(MagicMock(), "http://frigate.example.local:5000")
    coord = FrigateStationCoordinator(hass, client)
    dispatcher = FrigateEventDispatcher(
        hass, "entry-1", MediaTokenSigner(b"fallback-secret-key-32-bytes-long!"),
        operation_mode="ui_bridge", media_token_ttl=180,
    )
    bridge = FrigateMqttBridge(hass, "entry-1", "bad/prefix#", coord, dispatcher)
    assert bridge.topic_prefix == "frigate"

    async def _run() -> None:
        ok = await bridge.async_start()
        assert ok is False
        assert bridge.is_connected is False

    asyncio.run(_run())


def test_ws_events_subscribe_filters_quotas_and_cleanup() -> None:
    from homeassistant.components import websocket_api
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import FrigateApiClient
    from custom_components.frigate_station.coordinator import FrigateStationCoordinator, FrigateStationData
    from custom_components.frigate_station.models import parse_config_summary
    from custom_components.frigate_station.mqtt_bridge import FrigateEventDispatcher
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.ws_api import ws_events_subscribe

    hass = HomeAssistant()
    client = FrigateApiClient(MagicMock(), "http://frigate.example.local:5000")
    coord = FrigateStationCoordinator(hass, client)
    coord.async_set_updated_data(
        FrigateStationData(config=parse_config_summary(MOCK_FRIGATE_CONFIG, version="0.18.2"))
    )
    signer = MediaTokenSigner(b"ws-sub-secret-key-at-least-32-bytes!!")
    dispatcher = FrigateEventDispatcher(
        hass, "entry-1", signer, operation_mode="ui_bridge", media_token_ttl=180
    )
    hass.data[DOMAIN] = {
        "entry-1": FrigateStationRuntime(
            client=client,
            coordinator=coord,
            signer=signer,
            operation_mode="ui_bridge",
            media_token_ttl=180,
            dispatcher=dispatcher,
        )
    }

    conn = websocket_api.ActiveConnection("alice", is_admin=False)

    async def _run() -> None:
        # Subscribe up to quota (10)
        for i in range(1, 11):
            await ws_events_subscribe(
                hass,
                conn,
                {"id": i, "type": f"{DOMAIN}/events/subscribe", "channels": ["events"], "cameras": ["cam_front"]},
            )
            assert conn.results[-1][1]["subscribed"] is True
        assert dispatcher.subscription_count == 10

        # 11th subscription hits per-user quota
        await ws_events_subscribe(
            hass,
            conn,
            {"id": 11, "type": f"{DOMAIN}/events/subscribe", "channels": ["events"]},
        )
        assert conn.errors[-1][1] == "too_many_subscriptions"

        # Simulate client disconnect cleanup via connection.subscriptions
        for unsub in list(conn.subscriptions.values()):
            unsub()
        assert dispatcher.subscription_count == 0

    asyncio.run(_run())


def test_ws_exports_create_fail_closed_disk_policy() -> None:
    from homeassistant.components import websocket_api
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import FrigateApiClient, FrigateConnectionError
    from custom_components.frigate_station.coordinator import FrigateStationCoordinator, FrigateStationData
    from custom_components.frigate_station.models import parse_config_summary, parse_stats
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.ws_api import ws_exports_create, ws_system_stats

    hass = HomeAssistant()
    client = MagicMock(spec=FrigateApiClient)
    coord = FrigateStationCoordinator(hass, client)
    coord.async_set_updated_data(
        FrigateStationData(config=parse_config_summary(MOCK_FRIGATE_CONFIG, version="0.18.2"))
    )
    hass.data[DOMAIN] = {
        "entry-1": FrigateStationRuntime(
            client=client,
            coordinator=coord,
            signer=MediaTokenSigner(b"export-policy-secret-key-32-bytes!!"),
            operation_mode="ui_bridge",
            media_token_ttl=180,
            min_free_disk_percent=5.0,
            export_retention_days=30,
        )
    }
    conn = websocket_api.ActiveConnection("alice", is_admin=False)

    async def _run() -> None:
        # 1. /api/stats unreachable -> fail-closed storage_unavailable
        client.async_get_stats = AsyncMock(side_effect=FrigateConnectionError("timeout"))
        await ws_exports_create(
            hass, conn,
            {"id": 1, "type": f"{DOMAIN}/exports/create", "camera": "cam_front", "start_time": 1700000000, "end_time": 1700000100},
        )
        assert conn.errors[-1][1] == "storage_unavailable"

        # 2. Empty storage dict -> fail-closed disk_space_low
        client.async_get_stats = AsyncMock(return_value=parse_stats({"service": {"storage": {}}}))
        await ws_exports_create(
            hass, conn,
            {"id": 2, "type": f"{DOMAIN}/exports/create", "camera": "cam_front", "start_time": 1700000000, "end_time": 1700000100},
        )
        assert conn.errors[-1][1] == "disk_space_low"

        # 3. 4.9% free -> blocked
        client.async_get_stats = AsyncMock(
            return_value=parse_stats({"service": {"storage": {"/media/frigate/exports": {"total": 1000, "free": 49}}}})
        )
        await ws_exports_create(
            hass, conn,
            {"id": 3, "type": f"{DOMAIN}/exports/create", "camera": "cam_front", "start_time": 1700000000, "end_time": 1700000100},
        )
        assert conn.errors[-1][1] == "disk_space_low"

        # 4. Exactly 5.0% free -> allowed
        client.async_get_stats = AsyncMock(
            return_value=parse_stats({"service": {"storage": {"/media/frigate/exports": {"total": 1000, "free": 50}}}})
        )
        client.async_create_export = AsyncMock(
            return_value={"success": True, "export_id": "exp-new-1", "status": "in_progress", "message": "Started"}
        )
        await ws_exports_create(
            hass, conn,
            {"id": 4, "type": f"{DOMAIN}/exports/create", "camera": "cam_front", "start_time": 1700000000, "end_time": 1700000100},
        )
        assert conn.results[-1][1]["export_id"] == "exp-new-1"

        # 5. ws_system_stats fail-closed when coordinator.data is None
        coord.data = None
        await ws_system_stats(hass, conn, {"id": 5, "type": f"{DOMAIN}/system/stats"})
        assert conn.results[-1][1]["disk_policy"]["exports_blocked"] is True

    asyncio.run(_run())


def test_ws_admin_rbac_and_new_commands() -> None:
    from urllib.parse import parse_qs, urlparse

    from homeassistant.components import websocket_api
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import FrigateApiClient, FrigateApiError
    from custom_components.frigate_station.coordinator import FrigateStationCoordinator, FrigateStationData
    from custom_components.frigate_station.models import FrigateSearchResult, parse_config_summary, parse_event
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.ws_api import (
        ws_birdseye,
        ws_camera_toggle,
        ws_exports_delete,
        ws_ptz_info,
        ws_search_semantic,
    )

    hass = HomeAssistant()
    client = MagicMock(spec=FrigateApiClient)
    coord = FrigateStationCoordinator(hass, client)
    coord.async_set_updated_data(
        FrigateStationData(config=parse_config_summary(MOCK_FRIGATE_CONFIG, version="0.18.2"))
    )
    signer = MediaTokenSigner(b"rbac-commands-secret-key-32-bytes!!")
    hass.data[DOMAIN] = {
        "entry-1": FrigateStationRuntime(
            client=client,
            coordinator=coord,
            signer=signer,
            operation_mode="ui_bridge",
            media_token_ttl=180,
        )
    }

    user_conn = websocket_api.ActiveConnection("alice", is_admin=False)
    admin_conn = websocket_api.ActiveConnection("alice", is_admin=True)

    async def _run() -> None:
        # Non-admin blocked on admin endpoints
        await ws_camera_toggle(
            hass, user_conn,
            {"id": 1, "type": f"{DOMAIN}/camera/toggle", "camera": "cam_front", "feature": "detect", "enabled": False},
        )
        assert user_conn.errors[-1][1] == "unauthorized"

        await ws_exports_delete(
            hass, user_conn,
            {"id": 2, "type": f"{DOMAIN}/exports/delete", "export_id": "exp-1"},
        )
        assert user_conn.errors[-1][1] == "unauthorized"

        await ws_birdseye(
            hass, user_conn,
            {"id": 3, "type": f"{DOMAIN}/birdseye", "action": "set_mode", "mode": "continuous"},
        )
        assert user_conn.errors[-1][1] == "unauthorized"

        await ws_birdseye(
            hass, user_conn,
            {"id": 4, "type": f"{DOMAIN}/birdseye", "action": "toggle", "enabled": False},
        )
        assert user_conn.errors[-1][1] == "unauthorized"

        # Non-admin allowed on read/search endpoints
        client.async_get_ptz_info = AsyncMock(
            return_value={"features": ["pt", "zoom"], "presets": ["gate", "driveway"]}
        )
        await ws_ptz_info(hass, user_conn, {"id": 5, "type": f"{DOMAIN}/ptz/info", "camera": "cam_front"})
        ptz_res = user_conn.results[-1][1]
        assert ptz_res["pan_tilt"] is True
        assert ptz_res["presets"] == ["gate", "driveway"]

        client.async_search_events = AsyncMock(
            return_value=[
                FrigateSearchResult(
                    event=parse_event({"id": "evt-s1", "camera": "cam_front", "label": "person", "has_snapshot": True}),
                    search_distance=0.19,
                    search_source="thumbnail",
                )
            ]
        )
        await ws_search_semantic(
            hass, user_conn,
            {"id": 6, "type": f"{DOMAIN}/search/semantic", "query": "delivery person"},
        )
        search_res = user_conn.results[-1][1]["results"][0]
        assert search_res["search_distance"] == 0.19
        thumb_q = parse_qs(urlparse(search_res["thumbnail_url"]).query)
        assert thumb_q["uid"][0] == "alice"

        await ws_birdseye(hass, user_conn, {"id": 7, "type": f"{DOMAIN}/birdseye", "action": "get"})
        assert user_conn.results[-1][1]["stream_available"] is False
        assert user_conn.results[-1][1]["restream_hint"] is not None

        # Admin succeeds on camera/toggle, exports/delete, birdseye set_mode/toggle
        client.async_set_camera_feature = AsyncMock(return_value={"value": "OFF"})
        await ws_camera_toggle(
            hass, admin_conn,
            {"id": 10, "type": f"{DOMAIN}/camera/toggle", "camera": "cam_front", "feature": "record", "enabled": False},
        )
        assert admin_conn.results[-1][1]["upstream_feature"] == "recordings"
        assert coord.data.config.cameras["cam_front"].record_enabled is False

        client.async_delete_exports = AsyncMock(return_value=["exp-1", "exp-2"])
        await ws_exports_delete(
            hass, admin_conn,
            {"id": 11, "type": f"{DOMAIN}/exports/delete", "export_ids": ["exp-1", "exp-2"]},
        )
        assert admin_conn.results[-1][1] == {"deleted_ids": ["exp-1", "exp-2"], "deleted": True}

        await ws_birdseye(
            hass, admin_conn,
            {"id": 12, "type": f"{DOMAIN}/birdseye", "action": "set_mode", "mode": "continuous"},
        )
        assert coord.data.config.birdseye.mode == "continuous"

        # Redirect rejection in FrigateApiClient._request()
        redirect_resp = MagicMock()
        redirect_resp.status = 302
        redirect_cm = MagicMock()
        redirect_cm.__aenter__ = AsyncMock(return_value=redirect_resp)
        redirect_cm.__aexit__ = AsyncMock(return_value=False)
        sess = MagicMock()
        sess.request = MagicMock(return_value=redirect_cm)
        api_client = FrigateApiClient(sess, "http://frigate.example.local:5000", max_retries=0)
        with pytest.raises(FrigateApiError, match="redirect"):
            await api_client.async_get_stats()
        assert sess.request.call_args.kwargs["allow_redirects"] is False

    asyncio.run(_run())


def test_disk_policy_non_finite_and_multi_mount_fail_closed() -> None:
    from custom_components.frigate_station.models import FrigateStats

    # Non-finite free/total metrics must be skipped and fail-closed
    nan_stats = FrigateStats(
        storage={
            "/media/frigate/exports": {"total": 1000.0, "free": float("nan")},
            "/tmp/cache": {"total": float("inf"), "free": 500.0},
            "/dev/null": {"total": 0.0, "free": 0.0},
        }
    )
    res = nan_stats.evaluate_disk_policy(5.0, 30, fail_closed=True)
    assert res["exports_blocked"] is True
    assert res["blocked_reason"] == "no_valid_storage_metrics"
    assert res["min_free_percent_observed"] is None

    # Multi-mount: one healthy mount (80%) and one critical mount (4.99%) -> blocked
    multi = FrigateStats(
        storage={
            "/media/frigate/recordings": {"total": 1000.0, "free": 800.0},
            "/media/frigate/exports": {"total": 10000.0, "free": 499.0},
        }
    )
    res_multi = multi.evaluate_disk_policy(5.0, 30, fail_closed=True)
    assert res_multi["exports_blocked"] is True
    assert res_multi["blocked_reason"] == "disk_space_low"
    assert res_multi["critical_mount"] == "/media/frigate/exports"


def test_api_and_ws_advanced_validation_edge_cases() -> None:
    from homeassistant.components import websocket_api
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import FrigateApiClient, FrigateValidationError
    from custom_components.frigate_station.coordinator import FrigateStationCoordinator, FrigateStationData
    from custom_components.frigate_station.models import parse_config_summary
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.ws_api import ws_stream_webrtc_offer

    hass = HomeAssistant()
    sess = MagicMock()
    api_client = FrigateApiClient(sess, "http://frigate.example.local:5000", max_retries=0)
    api_client._request = AsyncMock(return_value={"success": True})
    api_client.invalidate_exports_cache = AsyncMock()

    coord = FrigateStationCoordinator(hass, api_client)
    coord.async_set_updated_data(
        FrigateStationData(
            config=parse_config_summary(
                {**MOCK_FRIGATE_CONFIG, "go2rtc": {"streams": {"cam_front_sub": ["rtsp://127.0.0.1/sub"]}}},
                version="0.18.2",
            )
        )
    )
    hass.data[DOMAIN] = {
        "entry-1": FrigateStationRuntime(
            client=api_client,
            coordinator=coord,
            signer=MediaTokenSigner(b"advanced-validation-secret-32byte!!"),
            operation_mode="ui_bridge",
            media_token_ttl=180,
        )
    }
    conn = websocket_api.ActiveConnection("alice", is_admin=True)

    async def _run() -> None:
        # 1. Deduplication in async_delete_exports
        deleted = await api_client.async_delete_exports(["exp-1", "exp-1", "exp-2"])
        assert deleted == ["exp-1", "exp-2"]

        # 2. Wildcard camera '*' rejected for non-birdseye features
        with pytest.raises(FrigateValidationError, match="Wildcard"):
            await api_client.async_set_camera_feature("*", "detect", "ON")

        # 3. Search time window validation (after > before and non-finite)
        with pytest.raises(FrigateValidationError, match="after"):
            await api_client.async_search_events("person", after=200.0, before=100.0)
        with pytest.raises(FrigateValidationError, match="finite"):
            await api_client.async_search_events("person", after=float("nan"))

        # 4. WebRTC offer JSON SDP answer & empty answer rejection
        api_client.async_go2rtc_webrtc_offer = AsyncMock(
            return_value=(b'{"sdp":"v=0\\r\\ns=answer\\r\\n"}', "application/json", 200)
        )
        await ws_stream_webrtc_offer(
            hass,
            conn,
            {"id": 1, "type": f"{DOMAIN}/stream/webrtc_offer", "stream": "cam_front_sub", "sdp": "v=0\r\n"},
        )
        assert conn.results[-1][1]["sdp"] == "v=0\r\ns=answer\r\n"

        api_client.async_go2rtc_webrtc_offer = AsyncMock(
            return_value=(b"   ", "application/sdp", 200)
        )
        await ws_stream_webrtc_offer(
            hass,
            conn,
            {"id": 2, "type": f"{DOMAIN}/stream/webrtc_offer", "stream": "cam_front_sub", "sdp": "v=0\r\n"},
        )
        assert conn.errors[-1][1] == "upstream_error"

    asyncio.run(_run())


def test_mqtt_audio_non_finite_and_clamp_disk_policy_nan() -> None:
    from homeassistant.components import mqtt, websocket_api
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station.api import FrigateApiClient
    from custom_components.frigate_station.coordinator import (
        FrigateStationCoordinator,
        FrigateStationData,
    )
    from custom_components.frigate_station.models import (
        clamp_disk_policy,
        parse_config_summary,
        parse_stats,
    )
    from custom_components.frigate_station.mqtt_bridge import (
        FrigateEventDispatcher,
        FrigateMqttBridge,
        SubscriptionFilter,
    )
    from custom_components.frigate_station.signing import MediaTokenSigner

    # 1. clamp_disk_policy must fall back to DEFAULT_MIN_FREE_DISK_PERCENT (5.0%) on NaN / Inf
    assert clamp_disk_policy(float("nan"), 30) == (5.0, 30)
    assert clamp_disk_policy(float("inf"), 30) == (5.0, 30)
    assert clamp_disk_policy(float("-inf"), float("nan")) == (5.0, 30)
    assert clamp_disk_policy(0.5, float("inf")) == (1.0, 30)

    # 2. FrigateMqttBridge audio telemetry must reject non-finite values (NaN / Inf)
    mqtt.test_broker.clear()
    hass = HomeAssistant()
    hass.config.components.add("mqtt")
    client = FrigateApiClient(MagicMock(), "http://frigate.example.local:5000")
    coord = FrigateStationCoordinator(hass, client)
    coord.async_set_updated_data(
        FrigateStationData(
            config=parse_config_summary(MOCK_FRIGATE_CONFIG, version="0.18.2"),
            stats=parse_stats(MOCK_FRIGATE_STATS),
        )
    )
    signer = MediaTokenSigner(b"audio-nonfinite-secret-key-32bytes!!")
    dispatcher = FrigateEventDispatcher(
        hass, "entry-1", signer, operation_mode="ui_bridge", media_token_ttl=180
    )
    bridge = FrigateMqttBridge(hass, "entry-1", "frigate", coord, dispatcher)

    conn = websocket_api.ActiveConnection("alice", is_admin=False)
    dispatcher.add_subscription(
        conn,
        1,
        "alice",
        SubscriptionFilter(channels=frozenset({"camera_state"})),
    )

    async def _run() -> None:
        await bridge.async_start()
        cb_audio = mqtt.test_broker["frigate/+/audio/dBFS"][0]
        for bad_payload in ("nan", "inf", "-inf", "NaN", "Infinity"):
            cb_audio(
                types.SimpleNamespace(
                    topic="frigate/cam_front/audio/dBFS", payload=bad_payload
                )
            )
        assert conn.sent_messages == []

        # Valid finite value must still pass after rejected non-finite payloads
        cb_audio(
            types.SimpleNamespace(
                topic="frigate/cam_front/audio/dBFS", payload="-42.5"
            )
        )
        assert len(conn.sent_messages) == 1
        assert conn.sent_messages[0]["event"]["payload"]["value"] == -42.5
        await bridge.async_stop()

    asyncio.run(_run())


def test_invalid_event_id_rejected_in_dispatch_and_semantic_search() -> None:
    from homeassistant.components import websocket_api
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import FrigateApiClient
    from custom_components.frigate_station.const import DOMAIN
    from custom_components.frigate_station.coordinator import (
        FrigateStationCoordinator,
        FrigateStationData,
    )
    from custom_components.frigate_station.models import (
        FrigateEvent,
        FrigateSearchResult,
        parse_config_summary,
    )
    from custom_components.frigate_station.mqtt_bridge import (
        FrigateEventDispatcher,
        SubscriptionFilter,
    )
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.ws_api import ws_search_semantic

    hass = HomeAssistant()
    signer = MediaTokenSigner(b"event-id-validation-secret-32byte!!")
    dispatcher = FrigateEventDispatcher(
        hass, "entry-1", signer, operation_mode="ui_bridge", media_token_ttl=180
    )
    conn = websocket_api.ActiveConnection("alice", is_admin=False)
    dispatcher.add_subscription(
        conn, 1, "alice", SubscriptionFilter(channels=frozenset({"events"}))
    )

    # 1. Path traversal / manipulated event_id must be skipped in MQTT/WS dispatch
    evil_event = FrigateEvent(
        event_id="../evil",
        camera="cam_front",
        label="person",
        score=0.9,
        top_score=0.95,
        start_time=1700000000.0,
        end_time=None,
        has_snapshot=True,
        has_clip=True,
        zones=(),
        retain_indefinitely=False,
    )
    dispatcher.dispatch("events", evil_event.to_dict(), event_type="new", event_obj=evil_event)
    assert conn.sent_messages == []

    good_event = FrigateEvent(
        event_id="1700000000.123456-abcde",
        camera="cam_front",
        label="person",
        score=0.9,
        top_score=0.95,
        start_time=1700000000.0,
        end_time=None,
        has_snapshot=True,
        has_clip=True,
        zones=(),
        retain_indefinitely=False,
    )
    dispatcher.dispatch("events", good_event.to_dict(), event_type="new", event_obj=good_event)
    assert len(conn.sent_messages) == 1
    assert "1700000000.123456-abcde" in conn.sent_messages[0]["event"]["payload"]["thumbnail_url"]

    # 2. ws_search_semantic must skip manipulated event_id and only return valid ones
    api_client = FrigateApiClient(MagicMock(), "http://frigate.example.local:5000")
    api_client.async_search_events = AsyncMock(
        return_value=[
            FrigateSearchResult(event=evil_event, search_distance=0.1, search_source="vision"),
            FrigateSearchResult(event=good_event, search_distance=0.2, search_source="vision"),
        ]
    )
    coord = FrigateStationCoordinator(hass, api_client)
    coord.async_set_updated_data(
        FrigateStationData(config=parse_config_summary(MOCK_FRIGATE_CONFIG, version="0.18.2"))
    )
    hass.data[DOMAIN] = {
        "entry-1": FrigateStationRuntime(
            client=api_client,
            coordinator=coord,
            signer=signer,
            operation_mode="ui_bridge",
            media_token_ttl=180,
        )
    }
    ws_conn = websocket_api.ActiveConnection("alice", is_admin=False)

    async def _run() -> None:
        await ws_search_semantic(
            hass,
            ws_conn,
            {"id": 10, "type": f"{DOMAIN}/search/semantic", "query": "person"},
        )
        results = ws_conn.results[-1][1]["results"]
        assert len(results) == 1
        assert results[0]["id"] == "1700000000.123456-abcde"

    asyncio.run(_run())


def test_zone_definition_parsing_and_clamping() -> None:
    """Verify ZoneDefinition parses CSV and list coordinates and clamps out-of-bounds values."""
    from custom_components.frigate_station.models import parse_config_summary

    raw = {
        "cameras": {
            "cam_front": {
                "enabled": True,
                "zones": {
                    "strasse": {
                        "coordinates": "0,0,0,0.235,0.32,-0.006,1.25",
                        "color": [255, 127, 14],
                        "objects": ["car"],
                    },
                    "einfahrt": {
                        "coordinates": [[0.06, 0.166], [-0.1, 1.5]],
                        "color": [31, 119, 180],
                        "objects": ["person", "car"],
                    },
                    "invalid": {
                        "coordinates": "0.1,nan,0.3,0.4",
                        "color": ["bad"],
                    },
                },
            }
        }
    }
    summary = parse_config_summary(
        raw,
        version="0.18.2",
        stats=parse_stats({"cameras": {"cam_front": {"camera_fps": 20.0, "detection_fps": 4.0}}}),
    )
    cam = summary.cameras["cam_front"]
    assert cam.zones == ("einfahrt", "invalid", "strasse")
    by_name = {zd.name: zd for zd in cam.zone_definitions}
    assert by_name["strasse"].points == ((0.0, 0.0), (0.0, 0.235), (0.32, 0.0))
    assert by_name["strasse"].color == (255, 127, 14)
    assert by_name["strasse"].objects == ("car",)
    assert by_name["einfahrt"].points == ((0.06, 0.166), (0.0, 1.0))
    assert by_name["invalid"].points == ()
    assert by_name["invalid"].color == (31, 119, 180)
    as_dict = cam.to_dict()
    assert len(as_dict["zone_definitions"]) == 3
    assert as_dict["zone_definitions"][2]["points"] == [[0.0, 0.0], [0.0, 0.235], [0.32, 0.0]]


def test_ptz_preset_with_spaces_and_ws_ptz_info_live_features() -> None:
    """Verify PTZ presets with spaces URL-encode safely and live ptz/info features govern zoom."""
    from homeassistant.components import websocket_api
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import (
        FrigateApiClient,
        FrigateValidationError,
        validate_ptz_preset,
    )
    from custom_components.frigate_station.const import DOMAIN
    from custom_components.frigate_station.coordinator import (
        FrigateStationCoordinator,
        FrigateStationData,
    )
    from custom_components.frigate_station.models import parse_config_summary
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.ws_api import ws_ptz_info

    assert validate_ptz_preset("aussichtspunkt 1") == "aussichtspunkt 1"
    for bad in ("", " ", "../evil", "preset/1", "preset?x=1", "preset\n1"):
        with pytest.raises(FrigateValidationError):
            validate_ptz_preset(bad)

    client = FrigateApiClient(MagicMock(), "http://frigate.example.local:5000")
    client._request = AsyncMock(return_value={"success": True})  # type: ignore[method-assign]
    asyncio.run(client.async_send_ptz_command("cam_front", "preset", preset="aussichtspunkt 1"))
    client._request.assert_awaited_once_with(
        "POST",
        "/api/cam_front/ptz/preset_aussichtspunkt%201",
        params=None,
    )

    hass = HomeAssistant()
    cfg = parse_config_summary(
        {
            "cameras": {
                "cam_front": {
                    "enabled": True,
                    "onvif": {"host": "192.0.2.50"},
                }
            }
        }
    )
    assert cfg.cameras["cam_front"].ptz.zoom is True

    client.async_get_ptz_info = AsyncMock(  # type: ignore[method-assign]
        return_value={"features": ["pt", "pt-r"], "presets": ["aussichtspunkt 1"]}
    )
    coord = FrigateStationCoordinator(hass, client)
    coord.async_set_updated_data(FrigateStationData(config=cfg))
    hass.data[DOMAIN] = {
        "entry-1": FrigateStationRuntime(
            client=client,
            coordinator=coord,
            signer=MediaTokenSigner(b"ptz-info-live-features-secret-32b!"),
            operation_mode="ui_bridge",
            media_token_ttl=180,
        )
    }
    conn = websocket_api.ActiveConnection("alice", is_admin=False)
    asyncio.run(ws_ptz_info(hass, conn, {"id": 1, "type": f"{DOMAIN}/ptz/info", "camera": "cam_front"}))
    res = conn.results[-1][1]
    assert res["pan_tilt"] is True
    assert res["zoom"] is False
    assert res["presets"] == ["aussichtspunkt 1"]


def test_ws_stream_urls_capabilities_and_snapshot_url() -> None:
    """Verify ws_stream_urls computes audio/MSE/2-way capabilities, expires_at and snapshot_url."""
    from homeassistant.components import websocket_api
    from homeassistant.core import HomeAssistant

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.api import FrigateApiClient
    from custom_components.frigate_station.const import DOMAIN
    from custom_components.frigate_station.coordinator import (
        FrigateStationCoordinator,
        FrigateStationData,
    )
    from custom_components.frigate_station.models import parse_config_summary
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.ws_api import ws_stream_urls

    hass = HomeAssistant()
    cfg = parse_config_summary(
        {
            "cameras": {
                "cam_front": {"enabled": True, "audio": {"enabled": True}},
                "cam_mobile": {"enabled": True, "audio": {"enabled": True}},
                "cam_carport": {"enabled": True, "audio": {"enabled": True}},
            },
            "go2rtc": {
                "streams": {
                    "cam_front_sub": {},
                    "cam_mobile": {},
                    "cam_carport": {},
                }
            },
        }
    )
    client = FrigateApiClient(MagicMock(), "http://frigate.example.local:5000")
    client.async_get_go2rtc_streams = AsyncMock(  # type: ignore[method-assign]
        return_value={
            "cam_front_sub": {
                "producers": [{"medias": ["video, recvonly, H264", "audio, recvonly, PCMA/8000"]}]
            },
            "cam_mobile": {
                "producers": [
                    {
                        "medias": [
                            "video, recvonly, H264",
                            "audio, recvonly, PCMA/8000",
                            "audio, sendonly, PCMA/8000",
                        ]
                    }
                ]
            },
            "cam_carport": {
                "producers": [{"medias": ["video, recvonly, H264", "audio, recvonly, AAC/48000"]}]
            },
        }
    )
    coord = FrigateStationCoordinator(hass, client)
    coord.async_set_updated_data(FrigateStationData(config=cfg))
    hass.data[DOMAIN] = {
        "entry-1": FrigateStationRuntime(
            client=client,
            coordinator=coord,
            signer=MediaTokenSigner(b"stream-caps-secret-32-bytes-long!"),
            operation_mode="ui_bridge",
            media_token_ttl=180,
        )
    }
    conn = websocket_api.ActiveConnection("alice", is_admin=False)

    async def _run() -> None:
        await ws_stream_urls(
            hass,
            conn,
            {"id": 1, "type": f"{DOMAIN}/stream/urls", "stream": "cam_front_sub", "camera": "cam_front"},
        )
        vorne = conn.results[-1][1]
        assert vorne["capabilities"] == {
            "video": True,
            "audio": True,
            "audio_codec": "PCMA/8000",
            "two_way_audio": False,
            "mse_audio_supported": False,
        }
        assert "/api/frigate_station/media/snapshot/cam_front/latest.jpg?" in vorne["snapshot_url"]
        assert isinstance(vorne["expires_at"], int)

        await ws_stream_urls(
            hass,
            conn,
            {"id": 2, "type": f"{DOMAIN}/stream/urls", "stream": "cam_mobile"},
        )
        mobil = conn.results[-1][1]
        assert mobil["capabilities"]["two_way_audio"] is True
        assert "/api/frigate_station/media/snapshot/cam_mobile/latest.jpg?" in mobil["snapshot_url"]

        await ws_stream_urls(
            hass,
            conn,
            {"id": 3, "type": f"{DOMAIN}/stream/urls", "stream": "cam_carport"},
        )
        carport = conn.results[-1][1]
        assert carport["capabilities"]["mse_audio_supported"] is True
        assert carport["capabilities"]["audio_codec"] == "AAC/48000"

    asyncio.run(_run())


def test_parse_event_audio_attributes_and_ws_min_dbfs_filter() -> None:
    """Verify parse_event normalizes audio_dbfs/event_type/attributes and ws_events_list filters."""
    from homeassistant.components import websocket_api

    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.const import DOMAIN
    from custom_components.frigate_station.coordinator import FrigateStationData
    from custom_components.frigate_station.models import (
        CameraMetadata,
        FrigateConfigSummary,
        parse_event,
    )
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.ws_api import ws_events_list

    audio_ev = parse_event(
        {
            "id": "ev-audio-1",
            "camera": "cam_front",
            "label": "bark",
            "start_time": 1700000100.0,
            "data": {"dbfs": -22.5, "score": 0.91, "attributes": {"dog_bark": True}},
        }
    )
    assert audio_ev.event_type == "audio"
    assert audio_ev.audio_dbfs == -22.5
    assert audio_ev.attributes == ("dog_bark",)
    serialized = audio_ev.to_dict()
    assert serialized["event_type"] == "audio"
    assert serialized["audio_dbfs"] == -22.5
    assert serialized["attributes"] == ["dog_bark"]

    clamped_ev = parse_event(
        {
            "id": "ev-audio-2",
            "camera": "cam_front",
            "label": "yell",
            "start_time": 1700000200.0,
            "data": {"dbfs": 12.0, "attributes": ["Loud", "Loud"]},
        }
    )
    assert clamped_ev.audio_dbfs == 0.0
    assert clamped_ev.attributes == ("Loud",)

    quiet_ev = parse_event(
        {
            "id": "ev-audio-3",
            "camera": "cam_front",
            "label": "speech",
            "start_time": 1700000300.0,
            "data": {"dbfs": -48.0},
        }
    )
    obj_ev = parse_event(
        {
            "id": "ev-obj-1",
            "camera": "cam_front",
            "label": "car",
            "sub_label": "Car-A",
            "start_time": 1700000400.0,
            "data": {"attributes": {"classification": "Autos"}},
        }
    )
    assert obj_ev.event_type == "object"
    assert obj_ev.attributes == ("Autos",)

    async def _run() -> None:
        hass = HomeAssistant()
        client = MagicMock()
        client.async_get_events = AsyncMock(
            return_value=[audio_ev, quiet_ev, obj_ev]
        )
        coordinator = MagicMock()
        coordinator.data = FrigateStationData(
            config=FrigateConfigSummary(
                cameras={"cam_front": CameraMetadata(name="cam_front")}
            )
        )
        runtime = FrigateStationRuntime(
            client=client,
            coordinator=coordinator,
            signer=MediaTokenSigner(bytes(range(32))),
            operation_mode="ui_bridge",
            media_token_ttl=180,
        )
        hass.data[DOMAIN] = {"e1": runtime}
        conn = websocket_api.ActiveConnection("user-1", is_admin=False)

        await ws_events_list(
            hass,
            conn,
            {
                "id": 10,
                "type": f"{DOMAIN}/events/list",
                "event_type": "audio",
                "min_dbfs": -25.0,
            },
        )
        res = conn.results[-1][1]
        assert [e["id"] for e in res["events"]] == ["ev-audio-1"]

    asyncio.run(_run())


def test_coordinator_auto_cleanup_expired_exports() -> None:
    """Verify coordinator deletes only completed expired exports in bounded batches."""
    import time as _time

    from custom_components.frigate_station.api import FrigateApiError
    from custom_components.frigate_station.coordinator import FrigateStationCoordinator
    from custom_components.frigate_station.models import (
        FrigateConfigSummary,
        FrigateExport,
        FrigateStats,
    )

    now = _time.time()
    old_done = FrigateExport(
        export_id="exp-old-1",
        camera="cam_front",
        name="Old",
        date=now - (35 * 86400),
        in_progress=False,
    )
    old_in_progress = FrigateExport(
        export_id="exp-running",
        camera="cam_front",
        name="Running",
        date=now - (40 * 86400),
        in_progress=True,
    )
    invalid_date = FrigateExport(
        export_id="exp-nodate",
        camera="cam_front",
        name="NoDate",
        date=0.0,
        in_progress=False,
    )
    fresh_done = FrigateExport(
        export_id="exp-fresh",
        camera="cam_front",
        name="Fresh",
        date=now - (5 * 86400),
        in_progress=False,
    )

    async def _run() -> None:
        hass = HomeAssistant()
        client = MagicMock()
        client.async_get_exports = AsyncMock(
            return_value=[old_done, old_in_progress, invalid_date, fresh_done]
        )
        client.async_delete_exports = AsyncMock(return_value={"deleted_ids": ["exp-old-1"], "count": 1})

        # 1. Default fail-closed (opt-in required): no deletion and no background task
        coord_default = FrigateStationCoordinator(hass, client, export_retention_days=30)
        assert coord_default.auto_cleanup_exports is False
        assert await coord_default.async_cleanup_expired_exports() == 0
        client.async_get_exports.assert_not_awaited()
        client.async_delete_exports.assert_not_awaited()
        coord_default.start_auto_cleanup()
        assert coord_default._cleanup_task is None

        # 2. Explicit opt-in: deletes only completed expired exports, never in _async_update_data
        coord = FrigateStationCoordinator(
            hass,
            client,
            export_retention_days=30,
            auto_cleanup_exports=True,
        )
        assert coord.auto_cleanup_exports is True
        client.async_get_config = AsyncMock(return_value=FrigateConfigSummary())
        client.async_get_stats = AsyncMock(return_value=FrigateStats())
        client.async_get_events = AsyncMock(return_value=[])
        client.async_get_reviews = AsyncMock(return_value=[])
        await coord._async_update_data()
        client.async_delete_exports.assert_not_awaited()

        entry = ConfigEntry(entry_id="entry-cleanup")
        orig_bg = entry.async_create_background_task
        bg_calls: list[str] = []

        def _spy_bg(h: Any, target: Any, name: str, eager_start: bool = True) -> Any:
            bg_calls.append(name)
            return orig_bg(h, target, name, eager_start=eager_start)

        entry.async_create_background_task = _spy_bg  # type: ignore[method-assign]
        coord.start_auto_cleanup(entry)
        assert bg_calls == ["frigate_station_export_cleanup"]
        assert coord._cleanup_task is not None
        coord.stop_auto_cleanup()
        await asyncio.sleep(0)
        assert coord._cleanup_task is None

        deleted = await coord.async_cleanup_expired_exports()
        assert deleted == 1
        client.async_delete_exports.assert_awaited_once_with(["exp-old-1"])
        assert coord.last_cleanup_deleted_count == 1
        assert coord.last_cleanup_at is not None

        # Upstream error is swallowed gracefully
        client.async_get_exports = AsyncMock(side_effect=FrigateApiError("boom"))
        deleted_err = await coord.async_cleanup_expired_exports()
        assert deleted_err == 0

    asyncio.run(_run())


def test_ws_events_list_facet_pagination_backfills_across_pages() -> None:
    """Verify ws_events_list scans older pages when event_type/min_dbfs filter out recent objects."""
    from custom_components.frigate_station import FrigateStationRuntime
    from custom_components.frigate_station.const import DOMAIN
    from custom_components.frigate_station.coordinator import (
        FrigateStationCoordinator,
        FrigateStationData,
    )
    from custom_components.frigate_station.models import (
        CameraMetadata,
        FrigateConfigSummary,
        FrigateEvent,
    )
    from custom_components.frigate_station.signing import MediaTokenSigner
    from custom_components.frigate_station.ws_api import ws_events_list

    # Page 1: 100 object events (newest), none match event_type="audio"
    page1 = [
        FrigateEvent(
            event_id=f"obj-{idx}",
            camera="cam_front",
            label="person",
            start_time=2000.0 - idx,
            event_type="object",
            has_clip=True,
            has_snapshot=True,
        )
        for idx in range(100)
    ]
    # Page 2: older audio events, one above min_dbfs (-30) and one below (-60)
    page2 = [
        FrigateEvent(
            event_id="aud-loud",
            camera="cam_front",
            label="bark",
            start_time=1500.0,
            event_type="audio",
            audio_dbfs=-30.0,
            has_clip=True,
            has_snapshot=False,
        ),
        FrigateEvent(
            event_id="aud-quiet",
            camera="cam_front",
            label="speech",
            start_time=1400.0,
            event_type="audio",
            audio_dbfs=-60.0,
            has_clip=True,
            has_snapshot=False,
        ),
    ]

    async def _fake_get_events(**kwargs: Any) -> list[FrigateEvent]:
        before = kwargs.get("before")
        if before is None:
            return page1
        return page2

    async def _run() -> None:
        hass = HomeAssistant()
        client = MagicMock()
        client.async_get_events = AsyncMock(side_effect=_fake_get_events)
        coord = FrigateStationCoordinator(hass, client)
        coord.data = FrigateStationData(
            config=FrigateConfigSummary(
                cameras={"cam_front": CameraMetadata(name="cam_front")}
            )
        )
        signer = MediaTokenSigner(b"secret-key-for-ws-facet-test-0001")
        runtime = FrigateStationRuntime(
            client=client,
            coordinator=coord,
            signer=signer,
            operation_mode="ui_bridge",
            media_token_ttl=180,
        )
        hass.data[DOMAIN] = {"entry-1": runtime}

        from homeassistant.components import websocket_api

        conn = websocket_api.ActiveConnection(user_id="user-1")
        await ws_events_list(
            hass,
            conn,
            {
                "id": 42,
                "type": f"{DOMAIN}/events/list",
                "event_type": "audio",
                "min_dbfs": -40.0,
                "limit": 10,
            },
        )
        assert len(conn.results) == 1
        req_id, payload = conn.results[0]
        assert req_id == 42
        assert [ev["id"] for ev in payload["events"]] == ["aud-loud"]
        assert client.async_get_events.await_count == 2

    asyncio.run(_run())

