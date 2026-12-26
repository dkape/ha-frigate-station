"""Shared lightweight Home Assistant & aiohttp stubs for Python 3.14 CI tests."""

from __future__ import annotations

import inspect
import sys
import types
from collections.abc import Callable
from enum import StrEnum
from typing import Any
from unittest.mock import AsyncMock, MagicMock


class _ServiceRegistry:
    """In-memory Home Assistant ServiceRegistry stub supporting SupportsResponse."""

    def __init__(self) -> None:
        self._services: dict[tuple[str, str], tuple[Any, Any, Any]] = {}

    def has_service(self, domain: str, service: str) -> bool:
        return (domain, service) in self._services

    def async_register(
        self,
        domain: str,
        service: str,
        handler: Any,
        schema: Any = None,
        supports_response: Any = None,
    ) -> None:
        self._services[(domain, service)] = (handler, schema, supports_response)

    def async_remove(self, domain: str, service: str) -> None:
        self._services.pop((domain, service), None)

    def services_for_domain(self, domain: str) -> list[str]:
        return sorted(svc for dom, svc in self._services if dom == domain)

    async def async_call(
        self,
        domain: str,
        service: str,
        service_data: dict[str, Any] | None = None,
        blocking: bool = False,
        return_response: bool = False,
    ) -> Any:
        entry = self._services.get((domain, service))
        if entry is None:
            raise KeyError(f"Service {domain}.{service} not registered")
        handler, _schema, _supports = entry
        call = types.SimpleNamespace(
            domain=domain,
            service=service,
            data=dict(service_data or {}),
        )
        res = handler(call)
        if inspect.isawaitable(res):
            res = await res
        return res if return_response else None


class _EntityRegistryEntry:
    def __init__(
        self,
        entity_id: str,
        *,
        platform: str,
        config_entry_id: str,
        unique_id: str = "",
        device_id: str | None = None,
    ) -> None:
        self.entity_id = entity_id
        self.platform = platform
        self.config_entry_id = config_entry_id
        self.unique_id = unique_id
        self.device_id = device_id


class _EntityRegistry:
    def __init__(self) -> None:
        self.entities: dict[str, _EntityRegistryEntry] = {}

    def async_get_or_create(
        self,
        domain: str,
        platform: str,
        unique_id: str,
        *,
        config_entry: Any = None,
        device_id: str | None = None,
        suggested_object_id: str | None = None,
    ) -> _EntityRegistryEntry:
        for existing in self.entities.values():
            if existing.platform == platform and existing.unique_id == unique_id:
                return existing
        slug = (suggested_object_id or unique_id).replace(":", "_").lower()
        entity_id = f"{domain}.{slug}"
        entry_id = getattr(config_entry, "entry_id", "") if config_entry else ""
        rec = _EntityRegistryEntry(
            entity_id,
            platform=platform,
            config_entry_id=entry_id,
            unique_id=unique_id,
            device_id=device_id,
        )
        self.entities[entity_id] = rec
        return rec

    def async_remove(self, entity_id: str) -> None:
        self.entities.pop(entity_id, None)


class _DeviceEntry:
    def __init__(
        self,
        device_id: str,
        *,
        identifiers: set[tuple[str, str]],
        config_entries: set[str],
        name: str | None = None,
    ) -> None:
        self.id = device_id
        self.identifiers = identifiers
        self.config_entries = config_entries
        self.name = name


class _DeviceRegistry:
    def __init__(self) -> None:
        self.devices: dict[str, _DeviceEntry] = {}
        self._seq = 0

    def async_get_or_create(
        self,
        *,
        config_entry_id: str,
        identifiers: set[tuple[str, str]],
        name: str | None = None,
        **kwargs: Any,
    ) -> _DeviceEntry:
        for dev in self.devices.values():
            if dev.identifiers & identifiers:
                dev.config_entries.add(config_entry_id)
                return dev
        self._seq += 1
        dev_id = f"dev-{self._seq}"
        dev = _DeviceEntry(
            dev_id,
            identifiers=set(identifiers),
            config_entries={config_entry_id},
            name=name,
        )
        self.devices[dev_id] = dev
        return dev

    def async_remove_device(self, device_id: str) -> None:
        self.devices.pop(device_id, None)

    def async_update_device(
        self, device_id: str, *, remove_config_entry_id: str | None = None
    ) -> None:
        dev = self.devices.get(device_id)
        if dev is None:
            return
        if remove_config_entry_id:
            dev.config_entries.discard(remove_config_entry_id)
        if not dev.config_entries:
            self.devices.pop(device_id, None)


def _make_config_entries_mock() -> MagicMock:
    ce = MagicMock()
    ce.async_entries = MagicMock(return_value=[])
    ce.async_forward_entry_setups = AsyncMock(return_value=True)
    ce.async_unload_platforms = AsyncMock(return_value=True)
    ce.async_reload = AsyncMock(return_value=True)
    return ce


def _ensure_homeassistant_base() -> None:
    if "voluptuous" not in sys.modules:
        vol = types.ModuleType("voluptuous")
        vol.Schema = lambda x: x  # type: ignore[attr-defined]
        vol.Required = lambda k, **kw: k  # type: ignore[attr-defined]
        vol.Optional = lambda k, **kw: k  # type: ignore[attr-defined]
        vol.In = lambda vals: vals  # type: ignore[attr-defined]
        vol.All = lambda *args: args  # type: ignore[attr-defined]
        vol.Any = lambda *args: args  # type: ignore[attr-defined]
        vol.Coerce = lambda t: t  # type: ignore[attr-defined]
        vol.Range = lambda **kw: kw  # type: ignore[attr-defined]
        sys.modules["voluptuous"] = vol
    else:
        vol = sys.modules["voluptuous"]
        if not hasattr(vol, "Any"):
            vol.Any = lambda *args: args  # type: ignore[attr-defined]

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

    if "homeassistant.core" not in sys.modules:
        ha_core = types.ModuleType("homeassistant.core")

        class SupportsResponse(StrEnum):
            NONE = "none"
            OPTIONAL = "optional"
            ONLY = "only"

        class ServiceCall:
            def __init__(
                self, domain: str = "", service: str = "", data: dict[str, Any] | None = None
            ) -> None:
                self.domain = domain
                self.service = service
                self.data = data or {}

        class HomeAssistant:
            def __init__(self) -> None:
                self.data: dict[str, Any] = {}
                self.http = MagicMock()
                self.http.async_register_static_paths = AsyncMock()
                self.config_entries = _make_config_entries_mock()
                self.config = types.SimpleNamespace(components=set())
                self.services = _ServiceRegistry()

        ha_core.HomeAssistant = HomeAssistant  # type: ignore[attr-defined]
        ha_core.ServiceCall = ServiceCall  # type: ignore[attr-defined]
        ha_core.SupportsResponse = SupportsResponse  # type: ignore[attr-defined]
        ha_core.callback = lambda fn: fn  # type: ignore[attr-defined]
        sys.modules["homeassistant.core"] = ha_core
    else:
        ha_core = sys.modules["homeassistant.core"]
        if not hasattr(ha_core, "SupportsResponse"):
            class SupportsResponse(StrEnum):
                NONE = "none"
                OPTIONAL = "optional"
                ONLY = "only"

            ha_core.SupportsResponse = SupportsResponse  # type: ignore[attr-defined]
        if not hasattr(ha_core, "ServiceCall"):
            class ServiceCall:
                def __init__(
                    self, domain: str = "", service: str = "", data: dict[str, Any] | None = None
                ) -> None:
                    self.domain = domain
                    self.service = service
                    self.data = data or {}

            ha_core.ServiceCall = ServiceCall  # type: ignore[attr-defined]
        orig_ha = ha_core.HomeAssistant
        if not hasattr(orig_ha, "_frigate_station_patched"):
            orig_init = orig_ha.__init__

            def _patched_init(self: Any, *args: Any, **kwargs: Any) -> None:
                orig_init(self, *args, **kwargs)
                if not hasattr(self, "services"):
                    self.services = _ServiceRegistry()
                if not hasattr(self.config_entries, "async_forward_entry_setups") or not isinstance(
                    self.config_entries.async_forward_entry_setups, AsyncMock
                ):
                    self.config_entries = _make_config_entries_mock()

            orig_ha.__init__ = _patched_init  # type: ignore[method-assign]
            orig_ha._frigate_station_patched = True  # type: ignore[attr-defined]


def install_ha_stubs() -> None:
    """Install comprehensive idempotent Home Assistant stubs for all 9 platforms & services."""
    _ensure_homeassistant_base()

    if "homeassistant.exceptions" not in sys.modules:
        ha_exc = types.ModuleType("homeassistant.exceptions")

        class HomeAssistantError(Exception):
            pass

        class ServiceValidationError(HomeAssistantError):
            pass

        ha_exc.HomeAssistantError = HomeAssistantError  # type: ignore[attr-defined]
        ha_exc.ServiceValidationError = ServiceValidationError  # type: ignore[attr-defined]
        sys.modules["homeassistant.exceptions"] = ha_exc

    if "homeassistant.const" not in sys.modules:
        ha_const = types.ModuleType("homeassistant.const")

        class EntityCategory(StrEnum):
            CONFIG = "config"
            DIAGNOSTIC = "diagnostic"

        class UnitOfTime(StrEnum):
            SECONDS = "s"
            MILLISECONDS = "ms"

        class UnitOfInformation(StrEnum):
            MEGABYTES = "MB"

        class Platform(StrEnum):
            CAMERA = "camera"
            BINARY_SENSOR = "binary_sensor"
            SENSOR = "sensor"
            SWITCH = "switch"
            NUMBER = "number"
            SELECT = "select"
            IMAGE = "image"
            BUTTON = "button"
            UPDATE = "update"

        ha_const.EntityCategory = EntityCategory  # type: ignore[attr-defined]
        ha_const.UnitOfTime = UnitOfTime  # type: ignore[attr-defined]
        ha_const.UnitOfInformation = UnitOfInformation  # type: ignore[attr-defined]
        ha_const.Platform = Platform  # type: ignore[attr-defined]
        sys.modules["homeassistant.const"] = ha_const

    if "homeassistant.config_entries" not in sys.modules:
        ha_ce = types.ModuleType("homeassistant.config_entries")

        class ConfigEntry:
            def __init__(
                self,
                *,
                entry_id: str = "entry-1",
                title: str = "Frigate Station",
                data: dict[str, Any] | None = None,
                options: dict[str, Any] | None = None,
                domain: str = "frigate_station",
                disabled_by: str | None = None,
            ) -> None:
                self.entry_id = entry_id
                self.title = title
                self.data = data or {}
                self.options = options or {}
                self.domain = domain
                self.disabled_by = disabled_by
                self.runtime_data: Any = None
                self._on_unload: list[Any] = []

            def async_on_unload(self, cb: Any) -> None:
                self._on_unload.append(cb)

            def async_create_background_task(
                self,
                hass: Any,
                target: Any,
                name: str,
                eager_start: bool = True,
            ) -> Any:
                import asyncio as _asyncio

                return _asyncio.create_task(target, name=name)

            def add_update_listener(self, cb: Any) -> Any:
                return cb

        class ConfigFlow:
            def __init_subclass__(cls, **kwargs: Any) -> None:
                pass

            def __init__(self) -> None:
                self.hass = sys.modules["homeassistant.core"].HomeAssistant()
                self._unique_id: str | None = None

            async def async_set_unique_id(self, uid: str) -> None:
                self._unique_id = uid

            def _abort_if_unique_id_configured(self) -> None:
                return None

            def async_create_entry(self, *, title: str, data: dict[str, Any]) -> dict[str, Any]:
                return {"type": "create_entry", "title": title, "data": data}

            def async_show_form(
                self, *, step_id: str, data_schema: Any = None, errors: dict[str, str] | None = None
            ) -> dict[str, Any]:
                return {"type": "form", "step_id": step_id, "errors": errors or {}}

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

    if "homeassistant.helpers" not in sys.modules:
        sys.modules["homeassistant.helpers"] = types.ModuleType("homeassistant.helpers")

    # Ensure dispatcher tracks listeners AND recorded_signals
    if "homeassistant.helpers.dispatcher" not in sys.modules:
        ha_dispatcher = types.ModuleType("homeassistant.helpers.dispatcher")
        dispatcher_signals: list[tuple[str, tuple[Any, ...]]] = []
        ha_dispatcher.recorded_signals = dispatcher_signals  # type: ignore[attr-defined]
        sys.modules["homeassistant.helpers.dispatcher"] = ha_dispatcher
    else:
        ha_dispatcher = sys.modules["homeassistant.helpers.dispatcher"]
        if not hasattr(ha_dispatcher, "recorded_signals"):
            ha_dispatcher.recorded_signals = []  # type: ignore[attr-defined]

    if not hasattr(ha_dispatcher, "_frigate_listeners"):
        listeners: dict[tuple[int, str], list[Callable[..., Any]]] = {}
        ha_dispatcher._frigate_listeners = listeners  # type: ignore[attr-defined]

        def async_dispatcher_send(hass: Any, signal: str, *args: Any) -> None:
            ha_dispatcher.recorded_signals.append((signal, args))
            for cb in list(listeners.get((id(hass), signal), ())):
                cb(*args)

        def async_dispatcher_connect(
            hass: Any, signal: str, target: Callable[..., Any]
        ) -> Callable[[], None]:
            key = (id(hass), signal)
            listeners.setdefault(key, []).append(target)

            def _unsub() -> None:
                lst = listeners.get(key, [])
                if target in lst:
                    lst.remove(target)

            return _unsub

        ha_dispatcher.async_dispatcher_send = async_dispatcher_send  # type: ignore[attr-defined]
        ha_dispatcher.async_dispatcher_connect = async_dispatcher_connect  # type: ignore[attr-defined]

    if "homeassistant.helpers.aiohttp_client" not in sys.modules:
        ha_aio = types.ModuleType("homeassistant.helpers.aiohttp_client")
        ha_aio.async_get_clientsession = lambda hass, verify_ssl=True: MagicMock()  # type: ignore[attr-defined]
        sys.modules["homeassistant.helpers.aiohttp_client"] = ha_aio

    if "homeassistant.helpers.storage" not in sys.modules:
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

    if "homeassistant.helpers.entity" not in sys.modules:
        ha_entity = types.ModuleType("homeassistant.helpers.entity")

        class Entity:
            hass: Any = None
            entity_id: str | None = None
            _attr_has_entity_name: bool = False
            _attr_name: str | None = None
            _attr_unique_id: str | None = None
            _attr_device_info: Any = None
            _attr_entity_category: Any = None
            _attr_icon: str | None = None
            _attr_extra_state_attributes: dict[str, Any] | None = None

            def __init__(self) -> None:
                self._on_remove: list[Callable[[], None]] = []
                self.state_writes: int = 0

            @property
            def unique_id(self) -> str | None:
                return getattr(self, "_attr_unique_id", None)

            @property
            def name(self) -> str | None:
                return getattr(self, "_attr_name", None)

            @property
            def device_info(self) -> Any:
                return getattr(self, "_attr_device_info", None)

            @property
            def entity_category(self) -> Any:
                return getattr(self, "_attr_entity_category", None)

            @property
            def icon(self) -> str | None:
                return getattr(self, "_attr_icon", None)

            @property
            def available(self) -> bool:
                return True

            def async_on_remove(self, func: Callable[[], None]) -> None:
                if not hasattr(self, "_on_remove"):
                    self._on_remove = []
                self._on_remove.append(func)

            def async_write_ha_state(self) -> None:
                self.state_writes = getattr(self, "state_writes", 0) + 1

            async def async_added_to_hass(self) -> None:
                return None

            async def async_will_remove_from_hass(self) -> None:
                for unsub in getattr(self, "_on_remove", []):
                    unsub()

        ha_entity.Entity = Entity  # type: ignore[attr-defined]
        sys.modules["homeassistant.helpers.entity"] = ha_entity

    if "homeassistant.helpers.entity_platform" not in sys.modules:
        ha_ep = types.ModuleType("homeassistant.helpers.entity_platform")
        ha_ep.AddEntitiesCallback = Any  # type: ignore[attr-defined]
        sys.modules["homeassistant.helpers.entity_platform"] = ha_ep

    if "homeassistant.helpers.device_registry" not in sys.modules:
        ha_dr = types.ModuleType("homeassistant.helpers.device_registry")

        class DeviceInfo(dict):
            def __init__(self, **kwargs: Any) -> None:
                super().__init__(**kwargs)

        def _get_dev_reg(hass: Any) -> _DeviceRegistry:
            reg = hass.data.get("_test_device_registry")
            if reg is None:
                reg = _DeviceRegistry()
                hass.data["_test_device_registry"] = reg
            return reg

        def _dev_entries_for_entry(reg: _DeviceRegistry, entry_id: str) -> list[_DeviceEntry]:
            return [d for d in reg.devices.values() if entry_id in d.config_entries]

        ha_dr.DeviceInfo = DeviceInfo  # type: ignore[attr-defined]
        ha_dr.async_get = _get_dev_reg  # type: ignore[attr-defined]
        ha_dr.async_entries_for_config_entry = _dev_entries_for_entry  # type: ignore[attr-defined]
        sys.modules["homeassistant.helpers.device_registry"] = ha_dr

    if "homeassistant.helpers.entity_registry" not in sys.modules:
        ha_er = types.ModuleType("homeassistant.helpers.entity_registry")

        def _get_ent_reg(hass: Any) -> _EntityRegistry:
            reg = hass.data.get("_test_entity_registry")
            if reg is None:
                reg = _EntityRegistry()
                hass.data["_test_entity_registry"] = reg
            return reg

        def _ent_entries_for_entry(
            reg: _EntityRegistry, entry_id: str
        ) -> list[_EntityRegistryEntry]:
            return [e for e in reg.entities.values() if e.config_entry_id == entry_id]

        ha_er.async_get = _get_ent_reg  # type: ignore[attr-defined]
        ha_er.async_entries_for_config_entry = _ent_entries_for_entry  # type: ignore[attr-defined]
        sys.modules["homeassistant.helpers.entity_registry"] = ha_er

    if "homeassistant.helpers.update_coordinator" not in sys.modules:
        ha_uc = types.ModuleType("homeassistant.helpers.update_coordinator")

        class UpdateFailed(Exception):
            pass

        class DataUpdateCoordinator:
            def __class_getitem__(cls, item: Any) -> type:
                return cls

            def __init__(
                self, hass: Any, logger: Any, *, name: str, update_interval: Any = None
            ) -> None:
                self.hass = hass
                self.logger = logger
                self.name = name
                self.update_interval = update_interval
                self.data: Any = None
                self.last_update_success: bool = True
                self._listeners: list[Callable[[], None]] = []

            def async_add_listener(self, update_callback: Callable[[], None]) -> Callable[[], None]:
                self._listeners.append(update_callback)
                return lambda: self._listeners.remove(update_callback) if update_callback in self._listeners else None

            def async_set_updated_data(self, data: Any) -> None:
                self.data = data
                self.last_update_success = True
                for cb in list(getattr(self, "_listeners", [])):
                    cb()

            async def async_config_entry_first_refresh(self) -> None:
                self.data = await self._async_update_data()  # type: ignore[attr-defined]
                self.last_update_success = True

        ha_uc.UpdateFailed = UpdateFailed  # type: ignore[attr-defined]
        ha_uc.DataUpdateCoordinator = DataUpdateCoordinator  # type: ignore[attr-defined]
        sys.modules["homeassistant.helpers.update_coordinator"] = ha_uc
    else:
        ha_uc = sys.modules["homeassistant.helpers.update_coordinator"]
        uc_cls = ha_uc.DataUpdateCoordinator
        if not hasattr(uc_cls, "last_update_success"):
            uc_cls.last_update_success = True

    if not hasattr(ha_uc, "CoordinatorEntity"):
        EntityCls = sys.modules["homeassistant.helpers.entity"].Entity

        class CoordinatorEntity(EntityCls):  # type: ignore[misc, valid-type]
            def __class_getitem__(cls, item: Any) -> type:
                return cls

            def __init__(self, coordinator: Any) -> None:
                super().__init__()
                self.coordinator = coordinator

            @property
            def available(self) -> bool:
                return bool(getattr(self.coordinator, "last_update_success", True))

        ha_uc.CoordinatorEntity = CoordinatorEntity  # type: ignore[attr-defined]

    if "homeassistant.components" not in sys.modules:
        sys.modules["homeassistant.components"] = types.ModuleType("homeassistant.components")

    EntityCls = sys.modules["homeassistant.helpers.entity"].Entity

    if "homeassistant.components.http" not in sys.modules:
        ha_http = types.ModuleType("homeassistant.components.http")

        class HomeAssistantView:
            pass

        class StaticPathConfig:
            def __init__(self, url_path: str, path: str, cache_headers: bool = True) -> None:
                self.url_path = url_path
                self.path = path
                self.cache_headers = cache_headers

        ha_http.HomeAssistantView = HomeAssistantView  # type: ignore[attr-defined]
        ha_http.StaticPathConfig = StaticPathConfig  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.http"] = ha_http
        sys.modules["homeassistant.components"].http = ha_http

    if "homeassistant.components.diagnostics" not in sys.modules:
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
        sys.modules["homeassistant.components"].diagnostics = ha_diag

    if "homeassistant.components.websocket_api" not in sys.modules:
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
        sys.modules["homeassistant.components"].websocket_api = ha_ws

    if "homeassistant.components.mqtt" not in sys.modules:
        ha_mqtt = types.ModuleType("homeassistant.components.mqtt")
        mqtt_broker: dict[str, list[Any]] = {}
        mqtt_unsub_calls: list[str] = []

        async def async_subscribe(
            hass: Any, topic: str, msg_callback: Any, encoding: str = "utf-8"
        ) -> Any:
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
        sys.modules["homeassistant.components"].mqtt = ha_mqtt

    if "homeassistant.components.panel_custom" not in sys.modules:
        pc = types.ModuleType("homeassistant.components.panel_custom")
        pc.async_register_panel = AsyncMock()  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.panel_custom"] = pc
        sys.modules["homeassistant.components"].panel_custom = pc

    if "homeassistant.components.frontend" not in sys.modules:
        fe = types.ModuleType("homeassistant.components.frontend")
        fe.async_remove_panel = MagicMock()  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.frontend"] = fe
        sys.modules["homeassistant.components"].frontend = fe

    if "homeassistant.components.camera" not in sys.modules:
        cam_mod = types.ModuleType("homeassistant.components.camera")

        class CameraEntityFeature(int):
            STREAM = 2

        class WebRTCAnswer:
            def __init__(self, answer: str) -> None:
                self.answer = answer

        class WebRTCError:
            def __init__(self, code: str, message: str) -> None:
                self.code = code
                self.message = message

        class Camera(EntityCls):  # type: ignore[misc, valid-type]
            _attr_supported_features: int = 0

            def __init__(self) -> None:
                if not hasattr(self, "_on_remove"):
                    super().__init__()

            @property
            def supported_features(self) -> int:
                return getattr(self, "_attr_supported_features", 0)

        cam_mod.Camera = Camera  # type: ignore[attr-defined]
        cam_mod.CameraEntityFeature = CameraEntityFeature  # type: ignore[attr-defined]
        cam_mod.WebRTCAnswer = WebRTCAnswer  # type: ignore[attr-defined]
        cam_mod.WebRTCError = WebRTCError  # type: ignore[attr-defined]
        cam_mod.WebRTCSendMessage = Any  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.camera"] = cam_mod

    if "homeassistant.components.binary_sensor" not in sys.modules:
        bs_mod = types.ModuleType("homeassistant.components.binary_sensor")

        class BinarySensorDeviceClass(StrEnum):
            MOTION = "motion"
            OCCUPANCY = "occupancy"
            SOUND = "sound"
            PROBLEM = "problem"

        class BinarySensorEntity(EntityCls):  # type: ignore[misc, valid-type]
            _attr_device_class: Any = None

            @property
            def device_class(self) -> Any:
                return getattr(self, "_attr_device_class", None)

        bs_mod.BinarySensorDeviceClass = BinarySensorDeviceClass  # type: ignore[attr-defined]
        bs_mod.BinarySensorEntity = BinarySensorEntity  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.binary_sensor"] = bs_mod

    if "homeassistant.components.sensor" not in sys.modules:
        s_mod = types.ModuleType("homeassistant.components.sensor")

        class SensorDeviceClass(StrEnum):
            DURATION = "duration"
            DATA_SIZE = "data_size"
            SOUND_PRESSURE = "sound_pressure"

        class SensorStateClass(StrEnum):
            MEASUREMENT = "measurement"
            TOTAL_INCREASING = "total_increasing"

        class SensorEntity(EntityCls):  # type: ignore[misc, valid-type]
            _attr_device_class: Any = None
            _attr_state_class: Any = None
            _attr_native_unit_of_measurement: str | None = None

            @property
            def device_class(self) -> Any:
                return getattr(self, "_attr_device_class", None)

            @property
            def state_class(self) -> Any:
                return getattr(self, "_attr_state_class", None)

            @property
            def native_unit_of_measurement(self) -> str | None:
                return getattr(self, "_attr_native_unit_of_measurement", None)

        s_mod.SensorDeviceClass = SensorDeviceClass  # type: ignore[attr-defined]
        s_mod.SensorStateClass = SensorStateClass  # type: ignore[attr-defined]
        s_mod.SensorEntity = SensorEntity  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.sensor"] = s_mod

    if "homeassistant.components.switch" not in sys.modules:
        sw_mod = types.ModuleType("homeassistant.components.switch")

        class SwitchEntity(EntityCls):  # type: ignore[misc, valid-type]
            pass

        sw_mod.SwitchEntity = SwitchEntity  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.switch"] = sw_mod

    if "homeassistant.components.number" not in sys.modules:
        num_mod = types.ModuleType("homeassistant.components.number")

        class NumberMode(StrEnum):
            BOX = "box"
            SLIDER = "slider"

        class NumberEntity(EntityCls):  # type: ignore[misc, valid-type]
            _attr_native_min_value: float = 0.0
            _attr_native_max_value: float = 100.0
            _attr_native_step: float = 1.0
            _attr_mode: Any = NumberMode.BOX

            @property
            def native_min_value(self) -> float:
                return self._attr_native_min_value

            @property
            def native_max_value(self) -> float:
                return self._attr_native_max_value

            @property
            def native_step(self) -> float:
                return self._attr_native_step

        num_mod.NumberMode = NumberMode  # type: ignore[attr-defined]
        num_mod.NumberEntity = NumberEntity  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.number"] = num_mod

    if "homeassistant.components.select" not in sys.modules:
        sel_mod = types.ModuleType("homeassistant.components.select")

        class SelectEntity(EntityCls):  # type: ignore[misc, valid-type]
            _attr_options: list[str] = []

            @property
            def options(self) -> list[str]:
                return getattr(self, "_attr_options", [])

        sel_mod.SelectEntity = SelectEntity  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.select"] = sel_mod

    if "homeassistant.components.image" not in sys.modules:
        img_mod = types.ModuleType("homeassistant.components.image")

        class ImageEntity(EntityCls):  # type: ignore[misc, valid-type]
            _attr_content_type: str = "image/jpeg"

            def __init__(self, hass: Any = None) -> None:
                if not hasattr(self, "_on_remove"):
                    super().__init__()
                self.hass = hass

            @property
            def content_type(self) -> str:
                return getattr(self, "_attr_content_type", "image/jpeg")

        img_mod.ImageEntity = ImageEntity  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.image"] = img_mod

    if "homeassistant.components.button" not in sys.modules:
        btn_mod = types.ModuleType("homeassistant.components.button")

        class ButtonDeviceClass(StrEnum):
            RESTART = "restart"

        class ButtonEntity(EntityCls):  # type: ignore[misc, valid-type]
            _attr_device_class: Any = None

            @property
            def device_class(self) -> Any:
                return getattr(self, "_attr_device_class", None)

        btn_mod.ButtonDeviceClass = ButtonDeviceClass  # type: ignore[attr-defined]
        btn_mod.ButtonEntity = ButtonEntity  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.button"] = btn_mod

    if "homeassistant.components.update" not in sys.modules:
        upd_mod = types.ModuleType("homeassistant.components.update")

        class UpdateEntityFeature(int):
            INSTALL = 1

        class UpdateEntity(EntityCls):  # type: ignore[misc, valid-type]
            _attr_supported_features: int = 0

            @property
            def supported_features(self) -> int:
                return getattr(self, "_attr_supported_features", 0)

        upd_mod.UpdateEntity = UpdateEntity  # type: ignore[attr-defined]
        upd_mod.UpdateEntityFeature = UpdateEntityFeature  # type: ignore[attr-defined]
        sys.modules["homeassistant.components.update"] = upd_mod
