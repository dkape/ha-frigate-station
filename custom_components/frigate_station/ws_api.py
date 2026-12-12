"""Home Assistant WebSocket API commands for Frigate Station."""

from __future__ import annotations

import inspect
import json
import math
import time
from typing import Any, cast

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from .api import (
    FrigateApiError,
    FrigateValidationError,
    extract_stream_capabilities,
    validate_camera,
    validate_go2rtc_stream,
    validate_identifier,
    validate_ptz_preset,
    validate_sub_label,
    validate_vod_window,
)
from .const import (
    BIRDSEYE_MODES,
    CAMERA_TOGGLE_FEATURE_MAP,
    DEFAULT_EXPORT_RETENTION_DAYS,
    DEFAULT_MIN_FREE_DISK_PERCENT,
    DOMAIN,
    MAX_EXPORT_DURATION_SECONDS,
    MAX_EXPORT_NAME_LENGTH,
    MAX_EXPORTS_DELETE_BATCH,
    MAX_SDP_BYTES,
    MAX_SEARCH_QUERY_LENGTH,
    MQTT_SUBSCRIPTION_CHANNELS,
    PTZ_ACTIONS,
    PTZ_SERVICE_DIRECTION_TO_MQTT,
)
from .models import clamp_disk_policy
from .mqtt_bridge import SubscriptionFilter, SubscriptionQuotaError


def _attach_signed_event_urls(
    item: dict[str, Any],
    ev: Any,
    signer: Any,
    user_id: str,
    ttl_seconds: int,
) -> bool:
    """Validate event_id and attach per-user HMAC-signed media URLs; return False if invalid."""
    try:
        clean_event_id = validate_identifier(ev.event_id, "event_id")
    except FrigateValidationError:
        return False

    item["thumbnail_url"] = signer.build_signed_url(
        f"/api/frigate_station/media/event/{clean_event_id}/thumbnail.webp",
        user_id,
        ttl_seconds=ttl_seconds,
    )
    if ev.has_snapshot:
        item["snapshot_url"] = signer.build_signed_url(
            f"/api/frigate_station/media/event/{clean_event_id}/snapshot.jpg",
            user_id,
            ttl_seconds=ttl_seconds,
        )
    if ev.has_clip:
        item["clip_url"] = signer.build_signed_url(
            f"/api/frigate_station/media/event/{clean_event_id}/clip.mp4",
            user_id,
            ttl_seconds=ttl_seconds,
        )
    return True


def _resolve_runtime(hass: HomeAssistant, entry_id: str | None = None) -> Any | None:
    entries = hass.data.get(DOMAIN, {})
    if entry_id:
        return entries.get(entry_id)
    for runtime in entries.values():
        if hasattr(runtime, "coordinator"):
            return runtime
    return None


def _runtime_disk_policy(runtime: Any) -> tuple[float, int]:
    return clamp_disk_policy(
        getattr(runtime, "min_free_disk_percent", DEFAULT_MIN_FREE_DISK_PERCENT),
        getattr(runtime, "export_retention_days", DEFAULT_EXPORT_RETENTION_DAYS),
    )


def _require_user_id(
    connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> str | None:
    """Return authenticated HA user_id or fail closed with an unauthorized error."""
    if connection.user is None or not getattr(connection.user, "id", None):
        connection.send_error(msg["id"], "unauthorized", "Authentication required")
        return None
    return str(connection.user.id)


def _allowed_go2rtc_streams(runtime: Any) -> frozenset[str] | None:
    data = getattr(runtime.coordinator, "data", None)
    if data is None:
        return None
    if hasattr(data, "allowed_go2rtc_streams"):
        return cast(frozenset[str], data.allowed_go2rtc_streams)
    config_streams = getattr(getattr(data, "config", None), "go2rtc_streams", ()) or ()
    allowed_cams = getattr(data, "allowed_cameras", ()) or ()
    return frozenset(config_streams) | frozenset(allowed_cams)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/config/get",
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_config_get(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return sanitized camera metadata, zones, labels, and operation mode."""
    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    data = runtime.coordinator.data
    user_id = _require_user_id(connection, msg)
    if user_id is None:
        return
    cameras_payload = []
    for name, meta in (data.config.cameras if data else {}).items():
        cam_dict = meta.to_dict()
        cam_dict["snapshot_url"] = runtime.signer.build_signed_url(
            f"/api/frigate_station/media/snapshot/{name}/latest.jpg",
            user_id,
            ttl_seconds=runtime.media_token_ttl,
        )
        cameras_payload.append(cam_dict)

    min_free, retention_days = _runtime_disk_policy(runtime)
    mqtt_bridge = getattr(runtime, "mqtt_bridge", None)
    connection.send_result(
        msg["id"],
        {
            "version": data.config.version if data else "unknown",
            "operation_mode": runtime.operation_mode,
            "loaded_platforms": list(getattr(runtime, "loaded_platforms", ())),
            "official_frigate_coexistence_detected": bool(
                getattr(runtime, "official_frigate_coexistence_detected", False)
            ),
            "mqtt_connected": bool(mqtt_bridge.is_connected) if mqtt_bridge else False,
            "cameras": cameras_payload,
            "labels": list(data.config.labels) if data else [],
            "zones": list(data.config.zones) if data else [],
            "go2rtc_streams": list(data.config.go2rtc_streams) if data else [],
            "birdseye": data.config.birdseye.to_dict() if data else {},
            "semantic_search": data.config.semantic_search.to_dict() if data else {},
            "disk_policy": {
                "min_free_disk_percent": min_free,
                "export_retention_days": retention_days,
            },
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/events/list",
        vol.Optional("entry_id"): str,
        vol.Optional("cameras"): [str],
        vol.Optional("labels"): [str],
        vol.Optional("zones"): [str],
        vol.Optional("sub_labels"): [str],
        vol.Optional("has_clip"): bool,
        vol.Optional("has_snapshot"): bool,
        vol.Optional("min_dbfs"): vol.All(
            vol.Coerce(float), vol.Range(min=-120.0, max=0.0)
        ),
        vol.Optional("event_type"): vol.In(("object", "audio")),
        vol.Optional("after"): vol.Coerce(float),
        vol.Optional("before"): vol.Coerce(float),
        vol.Optional("limit", default=50): vol.All(
            vol.Coerce(int), vol.Range(min=1, max=200)
        ),
    }
)
@websocket_api.async_response
async def ws_events_list(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """List Frigate events with HMAC-signed thumbnail/snapshot/clip URLs."""
    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    user_id = _require_user_id(connection, msg)
    if user_id is None:
        return

    allowed = (
        runtime.coordinator.data.allowed_cameras
        if runtime.coordinator.data
        else None
    )
    ttl = runtime.media_token_ttl
    min_dbfs = msg.get("min_dbfs")
    event_type = msg.get("event_type")
    requested_limit = int(msg.get("limit", 50))
    after = msg.get("after")
    cursor_before = msg.get("before")
    needs_post_filter = event_type is not None or min_dbfs is not None
    batch_limit = min(200, max(requested_limit * 2, 100)) if needs_post_filter else requested_limit
    max_scan_pages = 5 if needs_post_filter else 1

    serialized: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    try:
        cameras = [
            validate_camera(c, allowed_cameras=allowed)
            for c in msg.get("cameras", [])
        ] or None
        for _page in range(max_scan_pages):
            batch = await runtime.client.async_get_events(
                cameras=cameras,
                labels=msg.get("labels"),
                zones=msg.get("zones"),
                sub_labels=msg.get("sub_labels"),
                has_clip=msg.get("has_clip"),
                has_snapshot=msg.get("has_snapshot"),
                after=after,
                before=cursor_before,
                limit=batch_limit,
            )
            if not batch:
                break
            new_in_batch = False
            for ev in batch:
                if ev.event_id in seen_ids:
                    continue
                seen_ids.add(ev.event_id)
                new_in_batch = True
                if event_type is not None and ev.event_type != event_type:
                    continue
                if min_dbfs is not None and (
                    ev.audio_dbfs is None or ev.audio_dbfs < float(min_dbfs)
                ):
                    continue
                item = ev.to_dict()
                if not _attach_signed_event_urls(item, ev, runtime.signer, user_id, ttl):
                    continue
                serialized.append(item)
                if len(serialized) >= requested_limit:
                    break
            if len(serialized) >= requested_limit or len(batch) < batch_limit or not new_in_batch:
                break
            min_start = min(
                (
                    ev.start_time
                    for ev in batch
                    if isinstance(ev.start_time, (int, float))
                    and math.isfinite(ev.start_time)
                ),
                default=None,
            )
            if min_start is None:
                break
            next_before = min_start - 1e-3
            if cursor_before is not None and next_before >= float(cursor_before):
                break
            if after is not None and next_before < float(after):
                break
            cursor_before = next_before
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    connection.send_result(msg["id"], {"events": serialized[:requested_limit]})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/events/retain",
        vol.Required("event_id"): str,
        vol.Required("retain"): bool,
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_events_retain(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Protect or unprotect an event from Frigate cleanup."""
    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    try:
        event_id = validate_identifier(msg["event_id"], "event_id")
        await runtime.client.async_set_event_retain(event_id, bool(msg["retain"]))
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    connection.send_result(msg["id"], {"event_id": event_id, "retain": bool(msg["retain"])})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/reviews/list",
        vol.Optional("entry_id"): str,
        vol.Optional("cameras"): [str],
        vol.Optional("severity"): vol.In(("alert", "detection")),
        vol.Optional("reviewed"): bool,
        vol.Optional("after"): vol.Coerce(float),
        vol.Optional("before"): vol.Coerce(float),
        vol.Optional("limit", default=50): vol.All(
            vol.Coerce(int), vol.Range(min=1, max=200)
        ),
    }
)
@websocket_api.async_response
async def ws_reviews_list(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """List Frigate 0.18 review items."""
    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    allowed = (
        runtime.coordinator.data.allowed_cameras
        if runtime.coordinator.data
        else None
    )
    try:
        cameras = [
            validate_camera(c, allowed_cameras=allowed)
            for c in msg.get("cameras", [])
        ] or None
        reviews = await runtime.client.async_get_reviews(
            cameras=cameras,
            severity=msg.get("severity"),
            reviewed=msg.get("reviewed"),
            after=msg.get("after"),
            before=msg.get("before"),
            limit=msg.get("limit", 50),
        )
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    connection.send_result(
        msg["id"], {"reviews": [rev.to_dict() for rev in reviews]}
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/reviews/mark_reviewed",
        vol.Required("review_ids"): [str],
        vol.Optional("reviewed", default=True): bool,
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_reviews_mark_reviewed(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Mark review items as reviewed or unreviewed."""
    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    try:
        await runtime.client.async_mark_reviewed(
            msg["review_ids"], reviewed=bool(msg.get("reviewed", True))
        )
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    connection.send_result(msg["id"], {"updated": len(msg["review_ids"])})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/system/stats",
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_system_stats(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return latest Frigate system & detector stats."""
    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    data = runtime.coordinator.data
    min_free, retention_days = _runtime_disk_policy(runtime)
    if data is not None:
        payload = data.stats.to_dict()
        payload["disk_policy"] = data.stats.evaluate_disk_policy(
            min_free,
            retention_days,
        )
    else:
        payload = {
            "disk_policy": {
                "min_free_disk_percent": min_free,
                "export_retention_days": retention_days,
                "min_free_percent_observed": None,
                "critical_mount": None,
                "exports_blocked": True,
                "blocked_reason": "no_valid_storage_metrics",
            }
        }
    connection.send_result(msg["id"], payload)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/events/delete",
        vol.Required("event_id"): str,
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_events_delete(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Delete an event (requires HA admin privileges)."""
    if not connection.user or not getattr(connection.user, "is_admin", False):
        connection.send_error(msg["id"], "unauthorized", "Admin privileges required")
        return

    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    try:
        event_id = validate_identifier(msg["event_id"], "event_id")
        await runtime.client.async_delete_event(event_id)
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    connection.send_result(msg["id"], {"event_id": event_id, "deleted": True})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/recordings/segments",
        vol.Required("camera"): str,
        vol.Required("after"): vol.Coerce(float),
        vol.Required("before"): vol.Coerce(float),
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_recordings_segments(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Fetch 24/7 recording segments for a camera within a time window."""
    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    allowed = (
        runtime.coordinator.data.allowed_cameras
        if runtime.coordinator.data
        else None
    )
    try:
        clean_cam = validate_camera(msg["camera"], allowed_cameras=allowed)
        segments = await runtime.client.async_get_recording_segments(
            clean_cam,
            after=float(msg["after"]),
            before=float(msg["before"]),
        )
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    result: dict[str, Any] = {"camera": clean_cam, "segments": segments}
    user_id = getattr(getattr(connection, "user", None), "id", None)
    if user_id and hasattr(runtime, "signer"):
        try:
            start_ts, end_ts = validate_vod_window(msg["after"], msg["before"])
        except FrigateValidationError:
            pass
        else:
            result["vod_url"] = runtime.signer.build_signed_url(
                f"/api/frigate_station/vod/{clean_cam}/{start_ts}/{end_ts}/master.m3u8",
                str(user_id),
                ttl_seconds=runtime.media_token_ttl,
            )

    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/exports/list",
        vol.Optional("camera"): str,
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_exports_list(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """List Frigate clip exports with HMAC-signed download URLs."""
    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    user_id = _require_user_id(connection, msg)
    if user_id is None:
        return

    allowed = (
        runtime.coordinator.data.allowed_cameras
        if runtime.coordinator.data
        else None
    )
    try:
        camera_filter = (
            validate_camera(msg["camera"], allowed_cameras=allowed)
            if msg.get("camera") is not None
            else None
        )
        exports = await runtime.client.async_get_exports()
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    ttl = runtime.media_token_ttl
    serialized: list[dict[str, Any]] = []
    for exp in exports:
        if camera_filter is not None and exp.camera != camera_filter:
            continue
        item = exp.to_dict()
        if exp.export_id:
            item["download_url"] = runtime.signer.build_signed_url(
                f"/api/frigate_station/media/exports/{exp.export_id}",
                user_id,
                ttl_seconds=ttl,
            )
        serialized.append(item)

    connection.send_result(msg["id"], {"exports": serialized})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/vod/url",
        vol.Required("camera"): str,
        vol.Required("start"): vol.Coerce(float),
        vol.Required("end"): vol.Coerce(float),
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_vod_url(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return HMAC-signed VOD HLS master and index playlist URLs."""
    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    user_id = _require_user_id(connection, msg)
    if user_id is None:
        return

    allowed = (
        runtime.coordinator.data.allowed_cameras
        if runtime.coordinator.data
        else None
    )
    try:
        clean_cam = validate_camera(msg["camera"], allowed_cameras=allowed)
        start_ts, end_ts = validate_vod_window(msg["start"], msg["end"])
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return

    ttl = runtime.media_token_ttl
    base_prefix = f"/api/frigate_station/vod/{clean_cam}/{start_ts}/{end_ts}"
    connection.send_result(
        msg["id"],
        {
            "camera": clean_cam,
            "start": start_ts,
            "end": end_ts,
            "master_url": runtime.signer.build_signed_url(
                f"{base_prefix}/master.m3u8",
                user_id,
                ttl_seconds=ttl,
            ),
            "index_url": runtime.signer.build_signed_url(
                f"{base_prefix}/index.m3u8",
                user_id,
                ttl_seconds=ttl,
            ),
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/stream/urls",
        vol.Required("stream"): str,
        vol.Optional("camera"): str,
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_stream_urls(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return HTTP WebRTC signaling path, HMAC-signed WS relay URLs, capabilities and snapshot URL."""
    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    user_id = _require_user_id(connection, msg)
    if user_id is None:
        return

    data = getattr(runtime.coordinator, "data", None)
    allowed_cams = data.allowed_cameras if data is not None else None
    cameras_map = (
        getattr(getattr(data, "config", None), "cameras", {}) if data is not None else {}
    )

    try:
        clean_stream = validate_go2rtc_stream(
            msg["stream"], allowed_streams=_allowed_go2rtc_streams(runtime)
        )
        cam_name: str | None = None
        if msg.get("camera") is not None:
            cam_name = validate_camera(msg["camera"], allowed_cameras=allowed_cams)
        else:
            candidate = clean_stream.removesuffix("_sub")
            if candidate in cameras_map:
                cam_name = candidate
            elif clean_stream in cameras_map:
                cam_name = clean_stream
            elif allowed_cams is not None and candidate in allowed_cams:
                cam_name = candidate
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return

    cam_meta = cameras_map.get(cam_name) if cam_name else None
    streams_payload: dict[str, Any] = {}
    fetcher = getattr(runtime.client, "async_get_go2rtc_streams", None)
    if callable(fetcher):
        try:
            fetched = fetcher()
            if inspect.isawaitable(fetched):
                fetched = await fetched
            if isinstance(fetched, dict):
                streams_payload = fetched
        except (FrigateApiError, FrigateValidationError, TypeError, ValueError):
            streams_payload = {}

    fallback_audio = bool(cam_meta.audio_enabled) if cam_meta is not None else False
    capabilities = extract_stream_capabilities(
        streams_payload,
        clean_stream,
        fallback_audio=fallback_audio,
    )

    ttl = runtime.media_token_ttl
    expires_at = int(time.time()) + ttl
    payload: dict[str, Any] = {
        "stream": clean_stream,
        "webrtc_http_url": f"/api/frigate_station/webrtc/{clean_stream}",
        "webrtc_ws_url": runtime.signer.build_signed_url(
            f"/api/frigate_station/webrtc/{clean_stream}/ws",
            user_id,
            ttl_seconds=ttl,
        ),
        "mse_ws_url": runtime.signer.build_signed_url(
            f"/api/frigate_station/mse/{clean_stream}/ws",
            user_id,
            ttl_seconds=ttl,
        ),
        "expires_at": expires_at,
        "capabilities": capabilities,
    }
    if cam_name:
        payload["snapshot_url"] = runtime.signer.build_signed_url(
            f"/api/frigate_station/media/snapshot/{cam_name}/latest.jpg",
            user_id,
            ttl_seconds=ttl,
        )

    connection.send_result(msg["id"], payload)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/stream/webrtc_offer",
        vol.Required("stream"): str,
        vol.Required("sdp"): str,
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_stream_webrtc_offer(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Exchange a WebRTC SDP offer via Frigate go2rtc and return the SDP answer."""
    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    user_id = _require_user_id(connection, msg)
    if user_id is None:
        return

    try:
        clean_stream = validate_go2rtc_stream(
            msg["stream"], allowed_streams=_allowed_go2rtc_streams(runtime)
        )
        raw_sdp = msg.get("sdp")
        if not isinstance(raw_sdp, str):
            raise FrigateValidationError("SDP offer must be a string.")
        sdp_bytes = raw_sdp.encode("utf-8")
        if not sdp_bytes or len(sdp_bytes) > MAX_SDP_BYTES:
            raise FrigateValidationError(
                f"SDP offer must be between 1 and {MAX_SDP_BYTES} bytes."
            )
        if not raw_sdp.lstrip().startswith("v=0"):
            raise FrigateValidationError("Invalid SDP offer: missing v=0 header.")
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return

    try:
        answer_bytes, answer_ct, _ = await runtime.client.async_go2rtc_webrtc_offer(
            clean_stream,
            sdp_bytes,
            content_type="application/sdp",
        )
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    try:
        answer_text = answer_bytes.decode("utf-8")
    except UnicodeDecodeError as err:
        connection.send_error(
            msg["id"], "upstream_error", f"Invalid UTF-8 WebRTC answer: {err}"
        )
        return

    answer_sdp = answer_text
    if "json" in answer_ct.lower():
        try:
            parsed = json.loads(answer_text)
        except json.JSONDecodeError as err:
            connection.send_error(
                msg["id"], "upstream_error", f"Invalid JSON WebRTC answer: {err}"
            )
            return
        if isinstance(parsed, dict) and isinstance(parsed.get("sdp"), str):
            answer_sdp = parsed["sdp"]

    if not answer_sdp.strip():
        connection.send_error(
            msg["id"], "upstream_error", "Empty WebRTC SDP answer from Frigate"
        )
        return

    connection.send_result(
        msg["id"],
        {
            "stream": clean_stream,
            "sdp": answer_sdp,
            "type": "answer",
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/ptz/command",
        vol.Required("camera"): str,
        vol.Required("action"): vol.In(tuple(PTZ_ACTIONS)),
        vol.Optional("direction"): str,
        vol.Optional("speed"): vol.Coerce(float),
        vol.Optional("preset"): str,
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_ptz_command(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Send an ONVIF PTZ command for an allowlisted camera."""
    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    allowed = (
        runtime.coordinator.data.allowed_cameras
        if runtime.coordinator.data
        else None
    )
    try:
        clean_cam = validate_camera(msg["camera"], allowed_cameras=allowed)
        action = msg["action"]
        direction = msg.get("direction")
        speed = msg.get("speed")
        raw_preset = msg.get("preset")
        clean_preset: str | None = None

        if action not in PTZ_ACTIONS:
            raise FrigateValidationError(f"Unsupported PTZ action: {action!r}")

        mqtt_cmd: str | None = None
        if action == "stop":
            mqtt_cmd = PTZ_SERVICE_DIRECTION_TO_MQTT["stop"]
        elif action == "move":
            if direction not in {"up", "down", "left", "right"}:
                raise FrigateValidationError(f"Invalid PTZ move direction: {direction!r}")
            mqtt_cmd = PTZ_SERVICE_DIRECTION_TO_MQTT[direction]
        elif action == "zoom":
            if direction not in {"in", "out"}:
                raise FrigateValidationError(f"Invalid PTZ zoom direction: {direction!r}")
            mqtt_cmd = PTZ_SERVICE_DIRECTION_TO_MQTT[f"zoom_{direction}"]
        elif action == "preset":
            if not raw_preset:
                raise FrigateValidationError("PTZ preset name is required.")
            clean_preset = validate_ptz_preset(raw_preset)
            mqtt_cmd = f"preset_{clean_preset}"

        published_via_mqtt = False
        mqtt_bridge = getattr(runtime, "mqtt_bridge", None)
        if mqtt_bridge is not None and getattr(mqtt_bridge, "is_connected", False) and mqtt_cmd:
            published_via_mqtt = bool(
                await mqtt_bridge.async_publish_ptz(clean_cam, mqtt_cmd)
            )

        if not published_via_mqtt:
            await runtime.client.async_send_ptz_command(
                clean_cam,
                action,
                direction=direction,
                speed=speed,
                preset=clean_preset,
            )

        if clean_preset is not None and hasattr(runtime.coordinator, "async_apply_live_ptz_preset"):
            runtime.coordinator.async_apply_live_ptz_preset(clean_cam, clean_preset)
            dispatcher = getattr(runtime, "dispatcher", None)
            if dispatcher is not None:
                dispatcher.dispatch_entity_update("camera", clean_cam, "ptz_preset")
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    connection.send_result(
        msg["id"],
        {"camera": clean_cam, "action": msg["action"], "ok": True},
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/events/subscribe",
        vol.Optional("entry_id"): str,
        vol.Optional("channels", default=["events", "reviews"]): [
            vol.In(tuple(MQTT_SUBSCRIPTION_CHANNELS))
        ],
        vol.Optional("cameras"): [str],
        vol.Optional("labels"): [str],
        vol.Optional("zones"): [str],
        vol.Optional("severity"): [vol.In(("alert", "detection"))],
    }
)
@websocket_api.async_response
async def ws_events_subscribe(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Subscribe to live Frigate MQTT-backed push events over WebSocket."""
    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    user_id = _require_user_id(connection, msg)
    if user_id is None:
        return

    dispatcher = getattr(runtime, "dispatcher", None)
    if dispatcher is None:
        connection.send_error(
            msg["id"], "not_found", "Event dispatcher is not initialized"
        )
        return

    channels = frozenset(msg.get("channels") or ())
    if not channels:
        connection.send_error(
            msg["id"], "invalid_input", "channels must contain at least one channel"
        )
        return

    allowed = (
        runtime.coordinator.data.allowed_cameras
        if runtime.coordinator.data
        else None
    )
    try:
        cameras = (
            frozenset(
                validate_camera(cam, allowed_cameras=allowed) for cam in msg["cameras"]
            )
            if msg.get("cameras")
            else None
        )
        labels = (
            frozenset(validate_identifier(lbl, "label") for lbl in msg["labels"])
            if msg.get("labels")
            else None
        )
        zones = (
            frozenset(validate_identifier(z, "zone") for z in msg["zones"])
            if msg.get("zones")
            else None
        )
        severity = frozenset(msg["severity"]) if msg.get("severity") else None
        filters = SubscriptionFilter(
            channels=channels,
            cameras=cameras,
            labels=labels,
            zones=zones,
            severity=severity,
        )
        dispatcher.add_subscription(connection, msg["id"], user_id, filters)
    except SubscriptionQuotaError as err:
        connection.send_error(msg["id"], "too_many_subscriptions", str(err))
        return
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return

    mqtt_bridge = getattr(runtime, "mqtt_bridge", None)
    connection.send_result(
        msg["id"],
        {
            "subscribed": True,
            "channels": sorted(channels),
            "mqtt_connected": bool(mqtt_bridge.is_connected) if mqtt_bridge else False,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/camera/toggle",
        vol.Required("camera"): str,
        vol.Required("feature"): vol.In(tuple(CAMERA_TOGGLE_FEATURE_MAP)),
        vol.Required("enabled"): bool,
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_camera_toggle(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Toggle a camera feature (detect/recordings/snapshots/audio/alerts; admin RBAC)."""
    user_id = _require_user_id(connection, msg)
    if user_id is None:
        return
    if not getattr(connection.user, "is_admin", False):
        connection.send_error(msg["id"], "unauthorized", "Admin privileges required")
        return

    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    allowed = (
        runtime.coordinator.data.allowed_cameras
        if runtime.coordinator.data
        else None
    )
    requested_feature = str(msg["feature"])
    upstream_feature = CAMERA_TOGGLE_FEATURE_MAP[requested_feature]
    enabled = bool(msg["enabled"])

    try:
        clean_cam = validate_camera(msg["camera"], allowed_cameras=allowed)
        await runtime.client.async_set_camera_feature(
            clean_cam,
            upstream_feature,
            "ON" if enabled else "OFF",
        )
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    runtime.coordinator.async_apply_mqtt_camera_state(
        clean_cam, upstream_feature, enabled
    )
    dispatcher = getattr(runtime, "dispatcher", None)
    if dispatcher is not None:
        dispatcher.dispatch(
            "camera_state",
            {"camera": clean_cam, "feature": upstream_feature, "value": enabled},
            event_type="state",
        )

    connection.send_result(
        msg["id"],
        {
            "camera": clean_cam,
            "feature": requested_feature,
            "upstream_feature": upstream_feature,
            "enabled": enabled,
            "ok": True,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/ptz/info",
        vol.Required("camera"): str,
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_ptz_info(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return normalized ONVIF PTZ capabilities and presets for an allowlisted camera."""
    user_id = _require_user_id(connection, msg)
    if user_id is None:
        return

    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    allowed = (
        runtime.coordinator.data.allowed_cameras
        if runtime.coordinator.data
        else None
    )
    try:
        clean_cam = validate_camera(msg["camera"], allowed_cameras=allowed)
        raw = await runtime.client.async_get_ptz_info(clean_cam)
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    features = [str(f) for f in (raw.get("features") or []) if f is not None]
    presets = [str(p) for p in (raw.get("presets") or []) if p is not None]
    cam_meta = (
        runtime.coordinator.data.config.cameras.get(clean_cam)
        if runtime.coordinator.data
        else None
    )
    cam_ptz = cam_meta.ptz if cam_meta is not None else None
    if features:
        pan_tilt = any(f.startswith("pt") for f in features)
        zoom = any(f.startswith("zoom") for f in features)
        autotracking = "autotracking" in features
    else:
        pan_tilt = cam_ptz.pan_tilt if cam_ptz else False
        zoom = cam_ptz.zoom if cam_ptz else False
        autotracking = cam_ptz.autotracking if cam_ptz else False

    connection.send_result(
        msg["id"],
        {
            "camera": clean_cam,
            "pan_tilt": pan_tilt,
            "zoom": zoom,
            "autotracking": autotracking,
            "features": features,
            "presets": presets,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/exports/create",
        vol.Required("camera"): str,
        vol.Required("start_time"): vol.Coerce(float),
        vol.Required("end_time"): vol.Coerce(float),
        vol.Optional("source", default="recordings"): vol.In(("recordings", "preview")),
        vol.Optional("name"): str,
        vol.Optional("export_case_id"): str,
        vol.Optional("chapters"): vol.In(("none", "recording_segments", "review_items")),
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_exports_create(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Create a clip export after enforcing live fail-closed 5% disk-protection policy."""
    user_id = _require_user_id(connection, msg)
    if user_id is None:
        return

    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    allowed = (
        runtime.coordinator.data.allowed_cameras
        if runtime.coordinator.data
        else None
    )
    start_time = float(msg["start_time"])
    end_time = float(msg["end_time"])

    try:
        clean_cam = validate_camera(msg["camera"], allowed_cameras=allowed)
        if (
            not math.isfinite(start_time)
            or not math.isfinite(end_time)
            or start_time <= 0
            or start_time >= end_time
            or (end_time - start_time) > MAX_EXPORT_DURATION_SECONDS
        ):
            raise FrigateValidationError(
                f"Export window must be positive and <= {MAX_EXPORT_DURATION_SECONDS} seconds."
            )
        if msg.get("name") is not None:
            clean_name = str(msg["name"]).strip()
            if len(clean_name) > MAX_EXPORT_NAME_LENGTH or any(
                ord(ch) < 32 or ord(ch) == 127 for ch in clean_name
            ):
                raise FrigateValidationError("Invalid export name.")
        if msg.get("export_case_id") is not None:
            clean_case = validate_identifier(msg["export_case_id"], "export_case_id")
            if len(clean_case) > 30:
                raise FrigateValidationError("export_case_id must be <= 30 characters.")
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return

    # Fail-closed live /api/stats check before creating any export
    try:
        live_stats = await runtime.client.async_get_stats()
    except FrigateApiError as err:
        connection.send_error(
            msg["id"],
            "storage_unavailable",
            f"Unable to verify disk space before export (fail-closed): {err}",
        )
        return

    min_free, retention_days = _runtime_disk_policy(runtime)
    policy = live_stats.evaluate_disk_policy(
        min_free, retention_days, fail_closed=True
    )
    if policy.get("exports_blocked") or policy.get("min_free_percent_observed") is None:
        connection.send_error(
            msg["id"],
            "disk_space_low",
            (
                f"Export blocked by disk protection policy "
                f"(mount={policy.get('critical_mount')}, "
                f"free={policy.get('min_free_percent_observed')}%, "
                f"min_required={policy.get('min_free_disk_percent')}%, "
                f"reason={policy.get('blocked_reason')})"
            ),
        )
        return

    try:
        result = await runtime.client.async_create_export(
            clean_cam,
            start_time,
            end_time,
            source=str(msg.get("source", "recordings")),
            name=msg.get("name"),
            export_case_id=msg.get("export_case_id"),
            chapters=msg.get("chapters"),
        )
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    connection.send_result(
        msg["id"],
        {
            "export_id": str(result.get("export_id") or ""),
            "status": str(result.get("status") or "started"),
            "message": str(result.get("message") or ""),
            "disk_policy": policy,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/exports/delete",
        vol.Optional("export_id"): str,
        vol.Optional("export_ids"): [str],
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_exports_delete(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Delete one or more exports (requires HA admin privileges)."""
    user_id = _require_user_id(connection, msg)
    if user_id is None:
        return
    if not getattr(connection.user, "is_admin", False):
        connection.send_error(msg["id"], "unauthorized", "Admin privileges required")
        return

    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    raw_ids: list[str] = []
    if msg.get("export_id"):
        raw_ids.append(str(msg["export_id"]))
    if msg.get("export_ids"):
        raw_ids.extend(str(eid) for eid in msg["export_ids"])

    if not raw_ids or len(raw_ids) > MAX_EXPORTS_DELETE_BATCH:
        connection.send_error(
            msg["id"],
            "invalid_input",
            f"Provide between 1 and {MAX_EXPORTS_DELETE_BATCH} export IDs",
        )
        return

    try:
        deleted_ids = await runtime.client.async_delete_exports(raw_ids)
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    connection.send_result(
        msg["id"],
        {"deleted_ids": deleted_ids, "deleted": True},
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/search/semantic",
        vol.Required("query"): str,
        vol.Optional("search_type", default="thumbnail"): vol.In(
            ("thumbnail", "description")
        ),
        vol.Optional("cameras"): [str],
        vol.Optional("labels"): [str],
        vol.Optional("zones"): [str],
        vol.Optional("sub_labels"): [str],
        vol.Optional("after"): vol.Coerce(float),
        vol.Optional("before"): vol.Coerce(float),
        vol.Optional("min_score"): vol.All(
            vol.Coerce(float), vol.Range(min=0.0, max=1.0)
        ),
        vol.Optional("limit", default=25): vol.All(
            vol.Coerce(int), vol.Range(min=1, max=100)
        ),
        vol.Optional("offset", default=0): vol.All(
            vol.Coerce(int), vol.Range(min=0, max=1000)
        ),
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_search_semantic(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Run semantic CLIP/description event search with per-user signed media URLs."""
    user_id = _require_user_id(connection, msg)
    if user_id is None:
        return

    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    allowed = (
        runtime.coordinator.data.allowed_cameras
        if runtime.coordinator.data
        else None
    )
    query = str(msg["query"]).strip()
    if (
        not query
        or len(query) > MAX_SEARCH_QUERY_LENGTH
        or any(ord(ch) < 32 or ord(ch) == 127 for ch in query)
    ):
        connection.send_error(msg["id"], "invalid_input", "Invalid search query")
        return

    try:
        cameras = (
            [validate_camera(c, allowed_cameras=allowed) for c in msg["cameras"]]
            if msg.get("cameras")
            else None
        )
        labels = (
            [validate_identifier(lbl, "label") for lbl in msg["labels"]]
            if msg.get("labels")
            else None
        )
        zones = (
            [validate_identifier(z, "zone") for z in msg["zones"]]
            if msg.get("zones")
            else None
        )
        sub_labels = (
            [validate_sub_label(s) for s in msg["sub_labels"]]
            if msg.get("sub_labels")
            else None
        )
        results = await runtime.client.async_search_events(
            query,
            search_type=str(msg.get("search_type", "thumbnail")),
            cameras=cameras,
            labels=labels,
            zones=zones,
            sub_labels=sub_labels,
            after=msg.get("after"),
            before=msg.get("before"),
            min_score=msg.get("min_score"),
            limit=int(msg.get("limit", 25)),
            offset=int(msg.get("offset", 0)),
        )
    except FrigateValidationError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return
    except FrigateApiError as err:
        connection.send_error(msg["id"], "upstream_error", str(err))
        return

    serialized: list[dict[str, Any]] = []
    for res in results:
        ev = res.event
        item = res.to_dict()
        if not _attach_signed_event_urls(
            item, ev, runtime.signer, user_id, runtime.media_token_ttl
        ):
            continue
        serialized.append(item)

    connection.send_result(
        msg["id"],
        {
            "query": query,
            "search_type": str(msg.get("search_type", "thumbnail")),
            "results": serialized,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/birdseye",
        vol.Optional("action", default="get"): vol.In(("get", "set_mode", "toggle")),
        vol.Optional("mode"): vol.In(
            ("continuous", "motion", "objects", "CONTINUOUS", "MOTION", "OBJECTS")
        ),
        vol.Optional("enabled"): bool,
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_birdseye(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Get Birdseye status/stream URLs or update Birdseye mode/toggle (admin RBAC)."""
    user_id = _require_user_id(connection, msg)
    if user_id is None:
        return

    action = str(msg.get("action", "get"))
    if action in {"set_mode", "toggle"} and not getattr(
        connection.user, "is_admin", False
    ):
        connection.send_error(msg["id"], "unauthorized", "Admin privileges required")
        return

    runtime = _resolve_runtime(hass, msg.get("entry_id"))
    if runtime is None:
        connection.send_error(msg["id"], "not_found", "Frigate Station entry not found")
        return

    if action == "set_mode":
        raw_mode = msg.get("mode")
        if not raw_mode or str(raw_mode).upper() not in BIRDSEYE_MODES:
            connection.send_error(
                msg["id"], "invalid_input", "mode must be continuous, motion, or objects"
            )
            return
        mode_upper = str(raw_mode).upper()
        try:
            await runtime.client.async_set_camera_feature(
                "*", "birdseye_mode", mode_upper
            )
        except FrigateValidationError as err:
            connection.send_error(msg["id"], "invalid_input", str(err))
            return
        except FrigateApiError as err:
            connection.send_error(msg["id"], "upstream_error", str(err))
            return

        runtime.coordinator.async_apply_mqtt_camera_state(
            "*", "birdseye_mode", mode_upper
        )
        dispatcher = getattr(runtime, "dispatcher", None)
        if dispatcher is not None:
            dispatcher.dispatch(
                "camera_state",
                {"camera": "*", "feature": "birdseye_mode", "value": mode_upper},
                event_type="state",
            )
        connection.send_result(
            msg["id"], {"action": "set_mode", "mode": mode_upper.lower(), "ok": True}
        )
        return

    if action == "toggle":
        if "enabled" not in msg or msg["enabled"] is None:
            connection.send_error(
                msg["id"], "invalid_input", "enabled boolean is required for toggle"
            )
            return
        enabled = bool(msg["enabled"])
        try:
            await runtime.client.async_set_camera_feature(
                "*", "birdseye", "ON" if enabled else "OFF"
            )
        except FrigateValidationError as err:
            connection.send_error(msg["id"], "invalid_input", str(err))
            return
        except FrigateApiError as err:
            connection.send_error(msg["id"], "upstream_error", str(err))
            return

        runtime.coordinator.async_apply_mqtt_camera_state("*", "birdseye", enabled)
        dispatcher = getattr(runtime, "dispatcher", None)
        if dispatcher is not None:
            dispatcher.dispatch(
                "camera_state",
                {"camera": "*", "feature": "birdseye", "value": enabled},
                event_type="state",
            )
        connection.send_result(
            msg["id"], {"action": "toggle", "enabled": enabled, "ok": True}
        )
        return

    # action == "get"
    data = runtime.coordinator.data
    birdseye_cfg = data.config.birdseye if data else None
    allowed_streams = _allowed_go2rtc_streams(runtime) or frozenset()
    stream_available = bool(
        birdseye_cfg is not None
        and birdseye_cfg.enabled
        and birdseye_cfg.restream
        and ("birdseye" in allowed_streams)
    )
    if stream_available:
        webrtc_ws_url = runtime.signer.build_signed_url(
            "/api/frigate_station/webrtc/birdseye/ws",
            user_id,
            ttl_seconds=runtime.media_token_ttl,
        )
        mse_ws_url = runtime.signer.build_signed_url(
            "/api/frigate_station/mse/birdseye/ws",
            user_id,
            ttl_seconds=runtime.media_token_ttl,
        )
        webrtc_http_url = runtime.signer.build_signed_url(
            "/api/frigate_station/webrtc/birdseye",
            user_id,
            ttl_seconds=runtime.media_token_ttl,
        )
        restream_hint = None
    else:
        webrtc_ws_url = None
        mse_ws_url = None
        webrtc_http_url = None
        restream_hint = (
            "Enable birdseye.restream in Frigate config for live WebRTC/MSE streaming"
        )

    connection.send_result(
        msg["id"],
        {
            "birdseye": birdseye_cfg.to_dict() if birdseye_cfg else {},
            "stream_available": stream_available,
            "webrtc_ws_url": webrtc_ws_url,
            "mse_ws_url": mse_ws_url,
            "webrtc_http_url": webrtc_http_url,
            "restream_hint": restream_hint,
        },
    )


@callback
def async_register_ws_commands(hass: HomeAssistant) -> None:
    """Register Frigate Station WebSocket commands."""
    for handler in (
        ws_config_get,
        ws_events_list,
        ws_events_retain,
        ws_events_delete,
        ws_events_subscribe,
        ws_reviews_list,
        ws_reviews_mark_reviewed,
        ws_recordings_segments,
        ws_exports_list,
        ws_exports_create,
        ws_exports_delete,
        ws_vod_url,
        ws_stream_urls,
        ws_stream_webrtc_offer,
        ws_camera_toggle,
        ws_ptz_info,
        ws_ptz_command,
        ws_search_semantic,
        ws_birdseye,
        ws_system_stats,
    ):
        websocket_api.async_register_command(hass, handler)
