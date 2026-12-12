"""Home Assistant service handlers for Frigate Station."""

from __future__ import annotations

import asyncio
import logging
import math
import time
from datetime import datetime
from typing import Any

import voluptuous as vol
from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError

from .api import (
    FrigateApiError,
    FrigateValidationError,
    validate_camera,
    validate_identifier,
    validate_ptz_preset,
)
from .const import (
    ALL_SERVICES,
    DEFAULT_EXPORT_LOOKBACK_SECONDS,
    DEFAULT_PTZ_SPEED,
    DOMAIN,
    MAX_EXPORT_DURATION_SECONDS,
    MAX_EXPORT_LOOKBACK_SECONDS,
    MAX_EXPORT_RETENTION_DAYS,
    MAX_EXPORTS_DELETE_BATCH,
    MAX_PTZ_DURATION_SECONDS,
    MAX_PTZ_SPEED,
    MAX_REVIEW_BULK_IDS,
    MIN_EXPORT_RETENTION_DAYS,
    MIN_PTZ_SPEED,
    PTZ_SERVICE_DIRECTION_TO_MQTT,
    SERVICE_CLEANUP_OLD_EXPORTS,
    SERVICE_EXPORT_CLIP,
    SERVICE_MARK_REVIEWED,
    SERVICE_PTZ_MOVE,
    SERVICE_PTZ_PRESET,
)

_LOGGER = logging.getLogger(__name__)
_SERVICES_REGISTERED_KEY = "_frigate_station_services_registered"

EXPORT_CLIP_SCHEMA = vol.Schema(
    {
        vol.Required("camera"): str,
        vol.Optional("start_time"): vol.Any(int, float, str, datetime),
        vol.Optional("end_time"): vol.Any(int, float, str, datetime),
        vol.Optional("lookback_seconds"): vol.All(
            vol.Coerce(int), vol.Range(min=1, max=MAX_EXPORT_LOOKBACK_SECONDS)
        ),
        vol.Optional("source", default="recordings"): vol.In(("recordings", "preview")),
        vol.Optional("name"): str,
        vol.Optional("export_case_id"): str,
        vol.Optional("chapters"): vol.In(
            ("none", "recording_segments", "review_items")
        ),
        vol.Optional("entry_id"): str,
    }
)

PTZ_MOVE_SCHEMA = vol.Schema(
    {
        vol.Required("camera"): str,
        vol.Required("direction"): vol.In(tuple(PTZ_SERVICE_DIRECTION_TO_MQTT.keys())),
        vol.Optional("speed", default=DEFAULT_PTZ_SPEED): vol.All(
            vol.Coerce(float), vol.Range(min=MIN_PTZ_SPEED, max=MAX_PTZ_SPEED)
        ),
        vol.Optional("duration_seconds", default=0.0): vol.All(
            vol.Coerce(float), vol.Range(min=0.0, max=MAX_PTZ_DURATION_SECONDS)
        ),
        vol.Optional("entry_id"): str,
    }
)

PTZ_PRESET_SCHEMA = vol.Schema(
    {
        vol.Required("camera"): str,
        vol.Required("preset"): str,
        vol.Optional("entry_id"): str,
    }
)

MARK_REVIEWED_SCHEMA = vol.Schema(
    {
        vol.Optional("review_ids"): [str],
        vol.Optional("camera"): str,
        vol.Optional("before_timestamp"): vol.Coerce(float),
        vol.Optional("reviewed", default=True): bool,
        vol.Optional("entry_id"): str,
    }
)

CLEANUP_OLD_EXPORTS_SCHEMA = vol.Schema(
    {
        vol.Optional("retention_days"): vol.All(
            vol.Coerce(int),
            vol.Range(min=MIN_EXPORT_RETENTION_DAYS, max=MAX_EXPORT_RETENTION_DAYS),
        ),
        vol.Optional("camera"): str,
        vol.Optional("dry_run", default=False): bool,
        vol.Optional("entry_id"): str,
    }
)


def _iter_runtimes(hass: HomeAssistant) -> list[Any]:
    domain_data = hass.data.get(DOMAIN, {})
    return [
        val
        for val in domain_data.values()
        if hasattr(val, "client") and hasattr(val, "coordinator")
    ]


def _resolve_runtime(
    hass: HomeAssistant,
    entry_id: str | None = None,
    camera: str | None = None,
) -> Any:
    domain_data = hass.data.get(DOMAIN, {})
    if entry_id is not None:
        runtime = domain_data.get(entry_id)
        if runtime is None or not hasattr(runtime, "client"):
            raise ServiceValidationError(
                f"Frigate Station config entry not found: {entry_id}"
            )
        return runtime

    runtimes = _iter_runtimes(hass)
    if not runtimes:
        raise ServiceValidationError("No active Frigate Station config entry loaded.")

    if camera and len(runtimes) > 1:
        for rt in runtimes:
            data = getattr(rt.coordinator, "data", None)
            if data is not None and camera in data.allowed_cameras:
                return rt

    return runtimes[0]


def _parse_timestamp(value: Any, field: str) -> float:
    if isinstance(value, datetime):
        ts = value.timestamp()
    elif isinstance(value, (int, float)) and not isinstance(value, bool):
        ts = float(value)
    elif isinstance(value, str):
        raw = value.strip()
        try:
            ts = float(raw)
        except ValueError:
            try:
                ts = datetime.fromisoformat(raw.replace("Z", "+00:00")).timestamp()
            except ValueError as err:
                raise ServiceValidationError(
                    f"Invalid {field} timestamp: {value!r}"
                ) from err
    else:
        raise ServiceValidationError(f"Invalid {field} timestamp: {value!r}")

    if not math.isfinite(ts) or ts <= 0:
        raise ServiceValidationError(f"Invalid {field} timestamp: {value!r}")
    return ts


async def async_execute_ptz_command(
    runtime: Any,
    camera: str,
    mqtt_command: str,
    *,
    rest_action: str,
    rest_direction: str | None = None,
    rest_speed: float | None = None,
    rest_preset: str | None = None,
) -> str:
    """Send a PTZ command via MQTT primary transport with REST fallback."""
    mqtt_bridge = getattr(runtime, "mqtt_bridge", None)
    if (
        mqtt_bridge is not None
        and getattr(mqtt_bridge, "is_connected", False)
        and await mqtt_bridge.async_publish_ptz(camera, mqtt_command)
    ):
        return "mqtt"

    await runtime.client.async_send_ptz_command(
        camera,
        rest_action,
        direction=rest_direction,
        speed=rest_speed,
        preset=rest_preset,
    )
    return "rest"


async def async_execute_cleanup_old_exports(
    runtime: Any,
    *,
    retention_days: int | None = None,
    camera: str | None = None,
    dry_run: bool = False,
) -> dict[str, Any]:
    """Delete expired Frigate exports older than the configured retention period."""
    if retention_days is not None:
        if isinstance(retention_days, bool):
            raise FrigateValidationError("retention_days must be an integer.")
        effective_days = int(retention_days)
        if (
            effective_days < MIN_EXPORT_RETENTION_DAYS
            or effective_days > MAX_EXPORT_RETENTION_DAYS
        ):
            raise FrigateValidationError(
                f"retention_days must be between {MIN_EXPORT_RETENTION_DAYS} and {MAX_EXPORT_RETENTION_DAYS}."
            )
    else:
        effective_days = int(runtime.export_retention_days)

    allowed = (
        runtime.coordinator.data.allowed_cameras
        if getattr(runtime.coordinator, "data", None) is not None
        else None
    )
    clean_cam = (
        validate_camera(camera, allowed_cameras=allowed) if camera is not None else None
    )

    cutoff_ts = time.time() - (effective_days * 86400)
    exports = await runtime.client.async_get_exports()

    candidate_ids: list[str] = []
    skipped_in_progress = 0
    for exp in exports:
        if exp.in_progress:
            skipped_in_progress += 1
            continue
        if exp.date <= 0:
            continue
        if clean_cam is not None and exp.camera != clean_cam:
            continue
        if exp.date < cutoff_ts and exp.export_id:
            candidate_ids.append(exp.export_id)

    deleted_ids: list[str] = []
    if not dry_run and candidate_ids:
        for idx in range(0, len(candidate_ids), MAX_EXPORTS_DELETE_BATCH):
            chunk = candidate_ids[idx : idx + MAX_EXPORTS_DELETE_BATCH]
            deleted = await runtime.client.async_delete_exports(chunk)
            deleted_ids.extend(deleted)
    elif dry_run:
        deleted_ids = list(candidate_ids)

    _LOGGER.info(
        "Frigate export cleanup (retention=%dd, dry_run=%s, camera=%s): %d targeted, %d in-progress skipped",
        effective_days,
        bool(dry_run),
        clean_cam or "*",
        len(deleted_ids),
        skipped_in_progress,
    )
    return {
        "retention_days": effective_days,
        "cutoff_timestamp": cutoff_ts,
        "dry_run": bool(dry_run),
        "deleted_ids": deleted_ids,
        "deleted_count": len(deleted_ids),
        "skipped_in_progress": skipped_in_progress,
    }


def _validate_ptz_camera(runtime: Any, camera: str) -> str:
    data = getattr(runtime.coordinator, "data", None)
    allowed = data.allowed_cameras if data is not None else None
    clean_cam = validate_camera(camera, allowed_cameras=allowed)
    if data is not None:
        meta = data.config.cameras.get(clean_cam)
        if meta is not None and not (meta.ptz.pan_tilt or meta.ptz.zoom):
            raise ServiceValidationError(
                f"Camera {clean_cam!r} does not have ONVIF PTZ configured."
            )
    return clean_cam


async def _handle_export_clip(hass: HomeAssistant, call: ServiceCall) -> dict[str, Any]:
    data = dict(call.data)
    runtime = _resolve_runtime(
        hass, data.get("entry_id"), camera=data.get("camera")
    )
    allowed = (
        runtime.coordinator.data.allowed_cameras
        if getattr(runtime.coordinator, "data", None) is not None
        else None
    )
    try:
        clean_cam = validate_camera(data["camera"], allowed_cameras=allowed)

        raw_start = data.get("start_time")
        raw_end = data.get("end_time")
        lookback = data.get("lookback_seconds")

        if raw_start is None and raw_end is None:
            effective_lookback = (
                int(lookback)
                if lookback is not None
                else DEFAULT_EXPORT_LOOKBACK_SECONDS
            )
            if (
                effective_lookback < 1
                or effective_lookback > MAX_EXPORT_LOOKBACK_SECONDS
            ):
                raise FrigateValidationError(
                    f"lookback_seconds must be between 1 and {MAX_EXPORT_LOOKBACK_SECONDS}."
                )
            end_ts = time.time()
            start_ts = end_ts - effective_lookback
        elif raw_start is not None and raw_end is not None:
            start_ts = _parse_timestamp(raw_start, "start_time")
            end_ts = _parse_timestamp(raw_end, "end_time")
        else:
            raise ServiceValidationError(
                "Both start_time and end_time must be provided together."
            )

        if start_ts >= end_ts or (end_ts - start_ts) > MAX_EXPORT_DURATION_SECONDS:
            raise FrigateValidationError(
                f"Export duration must be positive and <= {MAX_EXPORT_DURATION_SECONDS} seconds."
            )

        live_stats = await runtime.client.async_get_stats()
        disk_policy = live_stats.evaluate_disk_policy(
            runtime.min_free_disk_percent,
            runtime.export_retention_days,
            fail_closed=True,
        )
        if disk_policy.get("exports_blocked"):
            raise ServiceValidationError(
                f"Export blocked by disk protection policy ({disk_policy.get('blocked_reason') or 'disk_space_low'})."
            )

        result = await runtime.client.async_create_export(
            clean_cam,
            start_ts,
            end_ts,
            source=str(data.get("source") or "recordings"),
            name=data.get("name"),
            export_case_id=data.get("export_case_id"),
            chapters=data.get("chapters"),
        )
    except ServiceValidationError:
        raise
    except FrigateValidationError as err:
        raise ServiceValidationError(str(err)) from err
    except FrigateApiError as err:
        raise HomeAssistantError(str(err)) from err

    return {
        "export_id": str(result.get("export_id") or result.get("id") or ""),
        "camera": clean_cam,
        "start_time": start_ts,
        "end_time": end_ts,
        "status": str(result.get("message") or "started"),
        "disk_policy": disk_policy,
    }


async def _handle_ptz_move(hass: HomeAssistant, call: ServiceCall) -> dict[str, Any]:
    data = dict(call.data)
    runtime = _resolve_runtime(
        hass, data.get("entry_id"), camera=data.get("camera")
    )
    try:
        clean_cam = _validate_ptz_camera(runtime, data["camera"])
        direction = str(data["direction"]).strip().lower()
        if direction not in PTZ_SERVICE_DIRECTION_TO_MQTT:
            raise FrigateValidationError(f"Unsupported PTZ direction: {direction!r}")

        speed = float(data.get("speed", DEFAULT_PTZ_SPEED))
        if not math.isfinite(speed) or speed < MIN_PTZ_SPEED or speed > MAX_PTZ_SPEED:
            raise FrigateValidationError(
                f"PTZ speed must be between {MIN_PTZ_SPEED} and {MAX_PTZ_SPEED}."
            )
        duration = float(data.get("duration_seconds", 0.0))
        if (
            not math.isfinite(duration)
            or duration < 0.0
            or duration > MAX_PTZ_DURATION_SECONDS
        ):
            raise FrigateValidationError(
                f"PTZ duration_seconds must be between 0 and {MAX_PTZ_DURATION_SECONDS}."
            )

        mqtt_cmd = PTZ_SERVICE_DIRECTION_TO_MQTT[direction]
        if direction == "stop":
            rest_action = "stop"
            rest_dir: str | None = None
        elif direction in {"zoom_in", "zoom_out"}:
            rest_action = "zoom"
            rest_dir = direction.removeprefix("zoom_")
        else:
            rest_action = "move"
            rest_dir = direction

        transport = await async_execute_ptz_command(
            runtime,
            clean_cam,
            mqtt_cmd,
            rest_action=rest_action,
            rest_direction=rest_dir,
            rest_speed=speed,
        )

        stopped = direction == "stop"
        if duration > 0.0 and direction != "stop":
            try:
                await asyncio.sleep(duration)
            finally:
                await asyncio.shield(
                    async_execute_ptz_command(
                        runtime,
                        clean_cam,
                        PTZ_SERVICE_DIRECTION_TO_MQTT["stop"],
                        rest_action="stop",
                    )
                )
            stopped = True
    except ServiceValidationError:
        raise
    except FrigateValidationError as err:
        raise ServiceValidationError(str(err)) from err
    except FrigateApiError as err:
        raise HomeAssistantError(str(err)) from err

    return {
        "camera": clean_cam,
        "direction": direction,
        "duration_seconds": duration,
        "transport": transport,
        "stopped": stopped,
    }


async def _handle_ptz_preset(hass: HomeAssistant, call: ServiceCall) -> dict[str, Any]:
    data = dict(call.data)
    runtime = _resolve_runtime(
        hass, data.get("entry_id"), camera=data.get("camera")
    )
    try:
        clean_cam = _validate_ptz_camera(runtime, data["camera"])
        clean_preset = validate_ptz_preset(data["preset"])
        transport = await async_execute_ptz_command(
            runtime,
            clean_cam,
            f"preset_{clean_preset}",
            rest_action="preset",
            rest_preset=clean_preset,
        )
        runtime.coordinator.async_apply_live_ptz_preset(clean_cam, clean_preset)
        dispatcher = getattr(runtime, "dispatcher", None)
        if dispatcher is not None:
            dispatcher.dispatch_entity_update("camera", clean_cam, "ptz_preset")
    except ServiceValidationError:
        raise
    except FrigateValidationError as err:
        raise ServiceValidationError(str(err)) from err
    except FrigateApiError as err:
        raise HomeAssistantError(str(err)) from err

    return {
        "camera": clean_cam,
        "preset": clean_preset,
        "transport": transport,
    }


async def _handle_mark_reviewed(
    hass: HomeAssistant, call: ServiceCall
) -> dict[str, Any]:
    data = dict(call.data)
    runtime = _resolve_runtime(
        hass, data.get("entry_id"), camera=data.get("camera")
    )
    allowed = (
        runtime.coordinator.data.allowed_cameras
        if getattr(runtime.coordinator, "data", None) is not None
        else None
    )
    try:
        raw_ids = data.get("review_ids")
        camera = data.get("camera")
        reviewed = bool(data.get("reviewed", True))
        before_ts = data.get("before_timestamp")
        if before_ts is not None:
            before_ts = float(before_ts)
            if not math.isfinite(before_ts):
                raise FrigateValidationError("before_timestamp must be finite.")

        if raw_ids is not None:
            if not isinstance(raw_ids, (list, tuple)) or not raw_ids:
                raise FrigateValidationError("review_ids must be a non-empty list.")
            if len(raw_ids) > MAX_REVIEW_BULK_IDS:
                raise FrigateValidationError(
                    f"review_ids exceeds maximum batch size of {MAX_REVIEW_BULK_IDS}."
                )
            target_ids = list(
                dict.fromkeys(
                    validate_identifier(str(rid), "review_id") for rid in raw_ids
                )
            )
        elif camera is not None:
            clean_cam = validate_camera(camera, allowed_cameras=allowed)
            items = await runtime.client.async_get_reviews(
                cameras=[clean_cam],
                reviewed=not reviewed,
                before=before_ts,
                limit=MAX_REVIEW_BULK_IDS,
            )
            target_ids = [item.review_id for item in items if item.review_id]
        else:
            raise ServiceValidationError(
                "Either review_ids or camera must be specified for mark_reviewed."
            )

        if target_ids:
            await runtime.client.async_mark_reviewed(target_ids, reviewed=reviewed)
    except ServiceValidationError:
        raise
    except FrigateValidationError as err:
        raise ServiceValidationError(str(err)) from err
    except FrigateApiError as err:
        raise HomeAssistantError(str(err)) from err

    return {
        "updated_ids": target_ids,
        "count": len(target_ids),
        "reviewed": reviewed,
    }


async def _handle_cleanup_old_exports(
    hass: HomeAssistant, call: ServiceCall
) -> dict[str, Any]:
    data = dict(call.data)
    runtime = _resolve_runtime(
        hass, data.get("entry_id"), camera=data.get("camera")
    )
    try:
        return await async_execute_cleanup_old_exports(
            runtime,
            retention_days=data.get("retention_days"),
            camera=data.get("camera"),
            dry_run=bool(data.get("dry_run", False)),
        )
    except ServiceValidationError:
        raise
    except FrigateValidationError as err:
        raise ServiceValidationError(str(err)) from err
    except FrigateApiError as err:
        raise HomeAssistantError(str(err)) from err


def async_register_services(hass: HomeAssistant) -> None:
    """Register all Frigate Station Home Assistant services idempotently."""
    domain_data = hass.data.setdefault(DOMAIN, {})
    if domain_data.get(_SERVICES_REGISTERED_KEY):
        return

    async def _export_clip(call: ServiceCall) -> dict[str, Any]:
        return await _handle_export_clip(hass, call)

    async def _ptz_move(call: ServiceCall) -> dict[str, Any]:
        return await _handle_ptz_move(hass, call)

    async def _ptz_preset(call: ServiceCall) -> dict[str, Any]:
        return await _handle_ptz_preset(hass, call)

    async def _mark_reviewed(call: ServiceCall) -> dict[str, Any]:
        return await _handle_mark_reviewed(hass, call)

    async def _cleanup_old_exports(call: ServiceCall) -> dict[str, Any]:
        return await _handle_cleanup_old_exports(hass, call)

    service_specs = (
        (SERVICE_EXPORT_CLIP, _export_clip, EXPORT_CLIP_SCHEMA),
        (SERVICE_PTZ_MOVE, _ptz_move, PTZ_MOVE_SCHEMA),
        (SERVICE_PTZ_PRESET, _ptz_preset, PTZ_PRESET_SCHEMA),
        (SERVICE_MARK_REVIEWED, _mark_reviewed, MARK_REVIEWED_SCHEMA),
        (
            SERVICE_CLEANUP_OLD_EXPORTS,
            _cleanup_old_exports,
            CLEANUP_OLD_EXPORTS_SCHEMA,
        ),
    )

    for service_name, handler, schema in service_specs:
        if not hass.services.has_service(DOMAIN, service_name):
            hass.services.async_register(
                DOMAIN,
                service_name,
                handler,
                schema=schema,
                supports_response=SupportsResponse.OPTIONAL,
            )

    domain_data[_SERVICES_REGISTERED_KEY] = True


def async_unregister_services(hass: HomeAssistant) -> None:
    """Unregister all Frigate Station services when no config entries remain."""
    for service_name in ALL_SERVICES:
        if hass.services.has_service(DOMAIN, service_name):
            hass.services.async_remove(DOMAIN, service_name)
    domain_data = hass.data.get(DOMAIN)
    if isinstance(domain_data, dict):
        domain_data[_SERVICES_REGISTERED_KEY] = False
