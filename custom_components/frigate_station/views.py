"""Authenticated HTTP proxy views for Frigate media (snapshots, thumbnails, clips, exports)."""

from __future__ import annotations

import asyncio
import json
import logging
import re
from typing import Any, Literal, cast

import aiohttp
from aiohttp import web
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant

from .api import (
    FrigateApiError,
    FrigateNotFoundError,
    FrigatePayloadTooLargeError,
    FrigateValidationError,
    UpstreamMediaStream,
    validate_camera,
    validate_export_video_path,
    validate_go2rtc_stream,
    validate_identifier,
    validate_range_header,
    validate_vod_asset,
    validate_vod_window,
)
from .const import (
    ALLOWED_UPSTREAM_RESPONSE_HEADERS,
    DOMAIN,
    EVENT_MEDIA_TYPES,
    MAX_PLAYLIST_BYTES,
    MAX_SDP_BYTES,
    MAX_WS_MESSAGE_BYTES,
    STREAM_CHUNK_SIZE,
    WS_HEARTBEAT_SECONDS,
)
from .signing import MediaTokenSigner, SignedClaims

_LOGGER = logging.getLogger(__name__)


def _get_primary_runtime(hass: HomeAssistant) -> Any | None:
    entries = hass.data.get(DOMAIN, {})
    for runtime in entries.values():
        if hasattr(runtime, "coordinator") and hasattr(runtime, "signer"):
            return runtime
    return None


def _verify_request_claims(request: web.Request, runtime: Any) -> SignedClaims | None:
    uid = request.query.get("uid")
    exp = request.query.get("exp")
    sig = request.query.get("sig")
    if hasattr(runtime.signer, "verify_claims"):
        return cast(SignedClaims | None, runtime.signer.verify_claims(request.path, uid, exp, sig))
    if runtime.signer.verify(request.path, uid, exp, sig):
        return SignedClaims(user_id=str(uid), exp=int(exp), path=request.path)
    return None


def _verify_request_signature(request: web.Request, runtime: Any) -> bool:
    return _verify_request_claims(request, runtime) is not None


def _extract_method(request: web.Request) -> str:
    raw_method = getattr(request, "method", "GET")
    if isinstance(raw_method, str) and raw_method in {"GET", "HEAD"}:
        return raw_method
    return "GET"


def _extract_range_header(request: web.Request) -> str | None:
    headers = getattr(request, "headers", None)
    if headers is None or not hasattr(headers, "get"):
        return None
    raw_range = headers.get("Range")
    return raw_range if isinstance(raw_range, str) else None


def _allowed_go2rtc_streams(runtime: Any) -> frozenset[str] | None:
    data = getattr(runtime.coordinator, "data", None)
    if data is None:
        return None
    if hasattr(data, "allowed_go2rtc_streams"):
        return cast(frozenset[str], data.allowed_go2rtc_streams)
    config_streams = getattr(getattr(data, "config", None), "go2rtc_streams", ()) or ()
    allowed_cams = getattr(data, "allowed_cameras", ()) or ()
    return frozenset(config_streams) | frozenset(allowed_cams)


async def _read_bounded_body(request: web.Request, max_bytes: int) -> bytes:
    """Read an HTTP request body up to max_bytes without unbounded buffering."""
    content = getattr(request, "content", None)
    if content is not None and hasattr(content, "iter_chunked"):
        buf = bytearray()
        async for chunk in content.iter_chunked(min(STREAM_CHUNK_SIZE, max_bytes + 1)):
            if not chunk:
                continue
            buf.extend(chunk)
            if len(buf) > max_bytes:
                raise FrigatePayloadTooLargeError(
                    f"Request body exceeds {max_bytes} bytes."
                )
        return bytes(buf)

    if content is not None and hasattr(content, "read"):
        buf = bytearray()
        while True:
            remaining = (max_bytes + 1) - len(buf)
            chunk = await content.read(remaining)
            if not chunk:
                break
            buf.extend(chunk)
            if len(buf) > max_bytes:
                raise FrigatePayloadTooLargeError(
                    f"Request body exceeds {max_bytes} bytes."
                )
        return bytes(buf)

    raw = await request.read()
    if len(raw) > max_bytes:
        raise FrigatePayloadTooLargeError(f"Request body exceeds {max_bytes} bytes.")
    return bytes(raw)


def _validate_sdp_offer_payload(body: bytes, content_type: str) -> str:
    """Validate an incoming WebRTC offer body (application/sdp or application/json)."""
    if not body:
        raise FrigateValidationError("WebRTC offer body must not be empty.")
    ct = (
        content_type.split(";", 1)[0].strip().lower()
        if isinstance(content_type, str)
        else ""
    )
    if ct == "application/sdp":
        try:
            text = body.decode("utf-8")
        except UnicodeDecodeError as err:
            raise FrigateValidationError("WebRTC SDP offer is not valid UTF-8.") from err
        if not text.lstrip().startswith("v=0"):
            raise FrigateValidationError("Invalid SDP offer: missing v=0 header.")
        return ct

    if ct == "application/json":
        try:
            parsed = json.loads(body.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as err:
            raise FrigateValidationError("Invalid JSON WebRTC offer.") from err
        if (
            not isinstance(parsed, dict)
            or not isinstance(parsed.get("sdp"), str)
            or "v=0" not in parsed["sdp"]
        ):
            raise FrigateValidationError(
                "JSON WebRTC offer must contain a valid 'sdp' string."
            )
        return ct

    raise FrigateValidationError(f"Unsupported Content-Type: {content_type!r}")


async def _stream_upstream_response(
    request: web.Request,
    upstream: UpstreamMediaStream,
    *,
    cache_control: str,
    extra_headers: dict[str, str] | None = None,
) -> web.StreamResponse:
    """Stream an upstream response chunk-by-chunk without full RAM buffering."""
    resp_headers: dict[str, str] = {}
    for header_name in ALLOWED_UPSTREAM_RESPONSE_HEADERS:
        val = upstream.headers.get(header_name)
        if val is not None:
            resp_headers[header_name] = val
    resp_headers["Cache-Control"] = cache_control
    resp_headers["X-Content-Type-Options"] = "nosniff"
    if extra_headers:
        resp_headers.update(extra_headers)

    response = web.StreamResponse(status=upstream.status, headers=resp_headers)
    await response.prepare(request)

    if _extract_method(request) == "HEAD":
        await response.write_eof()
        return response

    try:
        async for chunk in upstream.iter_chunks(STREAM_CHUNK_SIZE):
            await response.write(chunk)
        await response.write_eof()
    except ConnectionResetError:
        _LOGGER.debug("Client disconnected during media stream: %s", request.path)
    return response


class FrigateSnapshotView(HomeAssistantView):
    """Proxy view for latest camera snapshots with optional bbox/zones."""

    url = "/api/frigate_station/media/snapshot/{camera}/latest.jpg"
    name = "api:frigate_station:snapshot"
    requires_auth = False  # Validated via HMAC-SHA256 signed query parameters

    async def get(self, request: web.Request, camera: str) -> web.Response:
        """Serve latest camera snapshot after verifying signature and camera allowlist."""
        hass: HomeAssistant = request.app["hass"]
        runtime = _get_primary_runtime(hass)
        if runtime is None:
            return web.Response(status=503, text="Frigate Station not initialized")

        if not _verify_request_signature(request, runtime):
            return web.Response(status=403, text="Invalid or expired signature")

        allowed = (
            runtime.coordinator.data.allowed_cameras
            if runtime.coordinator.data
            else None
        )
        try:
            clean_cam = validate_camera(camera, allowed_cameras=allowed)
        except FrigateValidationError:
            return web.Response(status=404, text="Unknown camera")

        params: dict[str, Any] = {}
        for flag in ("bbox", "zones"):
            if request.query.get(flag) in ("0", "1"):
                params[flag] = request.query[flag]
        if "h" in request.query:
            try:
                height = max(64, min(int(request.query["h"]), 2160))
                params["h"] = height
            except ValueError:
                pass

        try:
            content, content_type = await runtime.client.async_fetch_media(
                f"/api/{clean_cam}/latest.jpg",
                params=params or None,
            )
        except FrigateApiError as err:
            _LOGGER.warning("Upstream Frigate media error: %s", err)
            return web.Response(status=502, text="Upstream Frigate media error")

        return web.Response(
            body=content,
            content_type=content_type,
            headers={"Cache-Control": "private, max-age=5"},
        )


class FrigateEventMediaView(HomeAssistantView):
    """Proxy view for Frigate event thumbnails, snapshots, and Range-streamed clips."""

    url = "/api/frigate_station/media/event/{event_id}/{media_type}"
    name = "api:frigate_station:event_media"
    requires_auth = False  # Validated via HMAC-SHA256 signed query parameters

    async def get(
        self, request: web.Request, event_id: str, media_type: str
    ) -> web.StreamResponse:
        """Serve event media (GET) with Range streaming for clip.mp4."""
        return await self._handle(request, event_id, media_type)

    async def head(
        self, request: web.Request, event_id: str, media_type: str
    ) -> web.StreamResponse:
        """Serve event media headers (HEAD) without reading body chunks."""
        return await self._handle(request, event_id, media_type)

    async def _handle(
        self, request: web.Request, event_id: str, media_type: str
    ) -> web.StreamResponse:
        hass: HomeAssistant = request.app["hass"]
        runtime = _get_primary_runtime(hass)
        if runtime is None:
            return web.Response(status=503, text="Frigate Station not initialized")

        if _verify_request_claims(request, runtime) is None:
            return web.Response(status=403, text="Invalid or expired signature")

        if media_type not in EVENT_MEDIA_TYPES:
            return web.Response(status=404, text="Unsupported media type")

        try:
            clean_id = validate_identifier(event_id, "event_id")
        except FrigateValidationError:
            return web.Response(status=400, text="Invalid event_id")

        method = _extract_method(request)
        if media_type == "clip.mp4":
            try:
                range_hdr = validate_range_header(_extract_range_header(request))
            except FrigateValidationError:
                return web.Response(status=400, text="Invalid Range header")

            try:
                async with runtime.client.async_open_media_stream(
                    f"/api/events/{clean_id}/clip.mp4",
                    method=method,
                    range_header=range_hdr,
                ) as upstream:
                    return await _stream_upstream_response(
                        request,
                        upstream,
                        cache_control="private, max-age=60",
                    )
            except FrigateNotFoundError:
                return web.Response(status=404, text="Event media not found")
            except FrigateApiError as err:
                _LOGGER.warning("Upstream Frigate media error: %s", err)
                return web.Response(status=502, text="Upstream Frigate media error")

        if method == "HEAD":
            try:
                async with runtime.client.async_open_media_stream(
                    f"/api/events/{clean_id}/{media_type}",
                    method="HEAD",
                ) as upstream:
                    return await _stream_upstream_response(
                        request,
                        upstream,
                        cache_control="private, max-age=60",
                    )
            except FrigateNotFoundError:
                return web.Response(status=404, text="Event media not found")
            except FrigateApiError as err:
                _LOGGER.warning("Upstream Frigate media error: %s", err)
                return web.Response(status=502, text="Upstream Frigate media error")

        try:
            content, content_type = await runtime.client.async_fetch_media(
                f"/api/events/{clean_id}/{media_type}"
            )
        except FrigateNotFoundError:
            return web.Response(status=404, text="Event media not found")
        except FrigateApiError as err:
            _LOGGER.warning("Upstream Frigate media error: %s", err)
            return web.Response(status=502, text="Upstream Frigate media error")

        return web.Response(
            body=content,
            content_type=content_type,
            headers={
                "Cache-Control": "private, max-age=60",
                "X-Content-Type-Options": "nosniff",
            },
        )


class FrigateExportDownloadView(HomeAssistantView):
    """Authenticated Range-streaming proxy view for Frigate clip exports."""

    url = "/api/frigate_station/media/exports/{export_id}"
    name = "api:frigate_station:export_download"
    requires_auth = False  # Validated via HMAC-SHA256 signed query parameters

    async def get(
        self, request: web.Request, export_id: str
    ) -> web.StreamResponse:
        """Stream an exported MP4 file with HTTP Range support."""
        return await self._handle(request, export_id)

    async def head(
        self, request: web.Request, export_id: str
    ) -> web.StreamResponse:
        """Serve export headers (HEAD) without reading body chunks."""
        return await self._handle(request, export_id)

    async def _handle(
        self, request: web.Request, export_id: str
    ) -> web.StreamResponse:
        hass: HomeAssistant = request.app["hass"]
        runtime = _get_primary_runtime(hass)
        if runtime is None:
            return web.Response(status=503, text="Frigate Station not initialized")

        if _verify_request_claims(request, runtime) is None:
            return web.Response(status=403, text="Invalid or expired signature")

        try:
            clean_id = validate_identifier(export_id, "export_id")
        except FrigateValidationError:
            return web.Response(status=400, text="Invalid export_id")

        try:
            range_hdr = validate_range_header(_extract_range_header(request))
        except FrigateValidationError:
            return web.Response(status=400, text="Invalid Range header")

        try:
            export = await runtime.client.async_resolve_export(clean_id)
        except FrigateApiError as err:
            _LOGGER.warning("Upstream Frigate export lookup error: %s", err)
            return web.Response(status=502, text="Upstream Frigate media error")

        if export is None:
            return web.Response(status=404, text="Export not found")
        if export.in_progress:
            return web.Response(status=409, text="Export is still in progress")

        try:
            filename = validate_export_video_path(export.video_path)
        except FrigateValidationError as err:
            _LOGGER.warning("Unsafe export video_path from Frigate: %s", err)
            return web.Response(status=502, text="Upstream Frigate media error")

        method = _extract_method(request)
        try:
            async with runtime.client.async_open_media_stream(
                f"/exports/{filename}",
                method=method,
                range_header=range_hdr,
            ) as upstream:
                return await _stream_upstream_response(
                    request,
                    upstream,
                    cache_control="private, max-age=300",
                    extra_headers={
                        "Content-Disposition": f'attachment; filename="{filename}"'
                    },
                )
        except FrigateNotFoundError:
            return web.Response(status=404, text="Export file not found")
        except FrigateApiError as err:
            _LOGGER.warning("Upstream Frigate export stream error: %s", err)
            return web.Response(status=502, text="Upstream Frigate media error")


_HLS_URI_TAG_PREFIXES = (
    "#EXT-X-MAP",
    "#EXT-X-MEDIA",
    "#EXT-X-I-FRAME-STREAM-INF",
    "#EXT-X-KEY",
)
_HLS_URI_ATTR_RE = re.compile(r'URI="([^"]+)"')


def rewrite_hls_playlist(
    text: str,
    *,
    base_proxy_prefix: str,
    signer: MediaTokenSigner,
    user_id: str,
    exp: int,
    now: float | None = None,
) -> str:
    """Rewrite relative HLS playlist URIs to non-amplifying signed proxy URLs."""
    rewritten_lines: list[str] = []
    for line in text.splitlines():
        stripped = line.strip()
        if not stripped:
            rewritten_lines.append(line)
            continue

        if stripped.startswith("#"):
            if stripped.startswith(_HLS_URI_TAG_PREFIXES):
                def _replace_uri(match: re.Match[str]) -> str:
                    clean_asset, _ = validate_vod_asset(match.group(1))
                    signed = signer.build_signed_url_with_exp(
                        f"{base_proxy_prefix}/{clean_asset}",
                        user_id,
                        exp,
                        now=now,
                    )
                    return f'URI="{signed}"'

                rewritten_lines.append(_HLS_URI_ATTR_RE.sub(_replace_uri, line))
            else:
                rewritten_lines.append(line)
            continue

        clean_asset, _ = validate_vod_asset(stripped)
        signed_url = signer.build_signed_url_with_exp(
            f"{base_proxy_prefix}/{clean_asset}",
            user_id,
            exp,
            now=now,
        )
        rewritten_lines.append(signed_url)

    result = "\n".join(rewritten_lines)
    if text.endswith("\n"):
        result += "\n"
    return result


class FrigateVodProxyView(HomeAssistantView):
    """Authenticated HLS VOD proxy with non-amplifying playlist rewriting."""

    url = "/api/frigate_station/vod/{camera}/{start}/{end}/{asset}"
    name = "api:frigate_station:vod_proxy"
    requires_auth = False  # Validated via HMAC-SHA256 signed query parameters

    async def get(
        self,
        request: web.Request,
        camera: str,
        start: str,
        end: str,
        asset: str,
    ) -> web.StreamResponse:
        """Serve rewritten HLS playlists or Range-streamed VOD segments."""
        return await self._handle(request, camera, start, end, asset)

    async def head(
        self,
        request: web.Request,
        camera: str,
        start: str,
        end: str,
        asset: str,
    ) -> web.StreamResponse:
        """Serve VOD playlist or segment headers without reading body chunks."""
        return await self._handle(request, camera, start, end, asset)

    async def _handle(
        self,
        request: web.Request,
        camera: str,
        start: str,
        end: str,
        asset: str,
    ) -> web.StreamResponse:
        hass: HomeAssistant = request.app["hass"]
        runtime = _get_primary_runtime(hass)
        if runtime is None:
            return web.Response(status=503, text="Frigate Station not initialized")

        claims = _verify_request_claims(request, runtime)
        if claims is None:
            return web.Response(status=403, text="Invalid or expired signature")

        allowed = (
            runtime.coordinator.data.allowed_cameras
            if runtime.coordinator.data
            else None
        )
        try:
            clean_cam = validate_camera(camera, allowed_cameras=allowed)
        except FrigateValidationError:
            return web.Response(status=404, text="Unknown camera")

        try:
            start_ts, end_ts = validate_vod_window(start, end)
        except FrigateValidationError:
            return web.Response(status=400, text="Invalid VOD time window")

        try:
            clean_asset, asset_kind = validate_vod_asset(asset)
        except FrigateValidationError:
            return web.Response(status=404, text="Unknown VOD asset")

        upstream_path = f"/vod/{clean_cam}/start/{start_ts}/end/{end_ts}/{clean_asset}"
        method = _extract_method(request)

        if asset_kind == "playlist":
            if method == "HEAD":
                try:
                    async with runtime.client.async_open_media_stream(
                        upstream_path, method="HEAD"
                    ) as upstream:
                        return await _stream_upstream_response(
                            request,
                            upstream,
                            cache_control="private, no-store",
                        )
                except FrigateNotFoundError:
                    return web.Response(status=404, text="VOD playlist not found")
                except FrigateApiError as err:
                    _LOGGER.warning("Upstream Frigate VOD error: %s", err)
                    return web.Response(status=502, text="Upstream Frigate media error")

            try:
                playlist_text, _ = await runtime.client.async_fetch_text_bounded(
                    upstream_path, max_bytes=MAX_PLAYLIST_BYTES
                )
            except FrigatePayloadTooLargeError:
                return web.Response(status=413, text="Playlist exceeds maximum size")
            except FrigateNotFoundError:
                return web.Response(status=404, text="VOD playlist not found")
            except FrigateApiError as err:
                _LOGGER.warning("Upstream Frigate VOD error: %s", err)
                return web.Response(status=502, text="Upstream Frigate media error")

            try:
                rewritten = rewrite_hls_playlist(
                    playlist_text,
                    base_proxy_prefix=f"/api/frigate_station/vod/{clean_cam}/{start_ts}/{end_ts}",
                    signer=runtime.signer,
                    user_id=claims.user_id,
                    exp=claims.exp,
                )
            except FrigateValidationError as err:
                _LOGGER.warning("Unsafe URI in upstream HLS playlist: %s", err)
                return web.Response(status=502, text="Upstream Frigate media error")

            return web.Response(
                text=rewritten,
                content_type="application/vnd.apple.mpegurl",
                headers={
                    "Cache-Control": "private, no-store",
                    "X-Content-Type-Options": "nosniff",
                },
            )

        # asset_kind == "segment"
        try:
            range_hdr = validate_range_header(_extract_range_header(request))
        except FrigateValidationError:
            return web.Response(status=400, text="Invalid Range header")

        try:
            async with runtime.client.async_open_media_stream(
                upstream_path, method=method, range_header=range_hdr
            ) as upstream:
                return await _stream_upstream_response(
                    request,
                    upstream,
                    cache_control="private, max-age=300",
                )
        except FrigateNotFoundError:
            return web.Response(status=404, text="VOD segment not found")
        except FrigateApiError as err:
            _LOGGER.warning("Upstream Frigate VOD segment error: %s", err)
            return web.Response(status=502, text="Upstream Frigate media error")


class FrigateGo2RtcWebRtcView(HomeAssistantView):
    """Authenticated HTTP WebRTC signaling proxy view for Frigate go2rtc."""

    url = "/api/frigate_station/webrtc/{stream}"
    name = "api:frigate_station:webrtc_offer"
    requires_auth = True

    async def post(self, request: web.Request, stream: str) -> web.Response:
        """Forward a bounded SDP/JSON WebRTC offer to go2rtc and return its answer."""
        hass: HomeAssistant = request.app["hass"]
        runtime = _get_primary_runtime(hass)
        if runtime is None:
            return web.Response(status=503, text="Frigate Station not initialized")

        try:
            clean_stream = validate_go2rtc_stream(
                stream, allowed_streams=_allowed_go2rtc_streams(runtime)
            )
        except FrigateValidationError:
            return web.Response(status=404, text="Unknown stream")

        try:
            body = await _read_bounded_body(request, MAX_SDP_BYTES)
        except FrigatePayloadTooLargeError:
            return web.Response(status=413, text="WebRTC offer exceeds maximum size")

        headers = getattr(request, "headers", None)
        raw_ct = (
            headers.get("Content-Type")
            if headers is not None and hasattr(headers, "get")
            else None
        ) or getattr(request, "content_type", "") or ""
        try:
            req_ct = _validate_sdp_offer_payload(body, str(raw_ct))
        except FrigateValidationError:
            return web.Response(status=400, text="Invalid WebRTC offer payload")

        try:
            answer_bytes, answer_ct, status = await runtime.client.async_go2rtc_webrtc_offer(
                clean_stream,
                body,
                content_type=req_ct,
            )
        except FrigateNotFoundError:
            return web.Response(status=404, text="Stream not found")
        except FrigateApiError as err:
            _LOGGER.warning("Upstream Frigate WebRTC error: %s", err)
            return web.Response(status=502, text="Upstream Frigate media error")

        clean_answer_ct = (
            answer_ct.split(";", 1)[0].strip() if isinstance(answer_ct, str) else req_ct
        ) or req_ct
        return web.Response(
            status=status if status in (200, 201) else 200,
            body=answer_bytes,
            content_type=clean_answer_ct,
            headers={
                "Cache-Control": "no-store",
                "X-Content-Type-Options": "nosniff",
            },
        )


async def _pump_ws_messages(source: Any, target: Any) -> None:
    """Forward text and binary WebSocket frames from source to target."""
    ws_msg_type = aiohttp.WSMsgType
    async for msg in source:
        msg_type = getattr(msg, "type", None)
        if msg_type == ws_msg_type.TEXT:
            await target.send_str(msg.data)
        elif msg_type == ws_msg_type.BINARY:
            await target.send_bytes(msg.data)
        elif msg_type in (
            ws_msg_type.CLOSE,
            ws_msg_type.CLOSING,
            ws_msg_type.CLOSED,
            ws_msg_type.ERROR,
        ):
            break


async def _relay_websockets(ws_client: Any, upstream_ws: Any) -> None:
    """Bidirectionally relay WebSocket frames until either side closes or errors."""
    client_to_upstream = asyncio.create_task(_pump_ws_messages(ws_client, upstream_ws))
    upstream_to_client = asyncio.create_task(_pump_ws_messages(upstream_ws, ws_client))
    try:
        done, pending = await asyncio.wait(
            {client_to_upstream, upstream_to_client},
            return_when=asyncio.FIRST_COMPLETED,
        )
        for task in pending:
            task.cancel()
        if pending:
            await asyncio.gather(*pending, return_exceptions=True)
        for task in done:
            exc = task.exception()
            if exc is not None and not isinstance(exc, (ConnectionResetError, asyncio.CancelledError)):
                _LOGGER.debug("go2rtc WebSocket relay ended with error: %s", exc)
    finally:
        if not getattr(ws_client, "closed", False):
            await ws_client.close()
        if not getattr(upstream_ws, "closed", False):
            await upstream_ws.close()


async def _handle_go2rtc_ws_relay(
    request: web.Request,
    stream: str,
    mode: Literal["webrtc", "mse"],
) -> web.StreamResponse:
    """Authenticate, open upstream go2rtc WS before upgrade, and relay frames."""
    hass: HomeAssistant = request.app["hass"]
    runtime = _get_primary_runtime(hass)
    if runtime is None:
        return web.Response(status=503, text="Frigate Station not initialized")

    if _verify_request_claims(request, runtime) is None:
        return web.Response(status=403, text="Invalid or expired signature")

    try:
        clean_stream = validate_go2rtc_stream(
            stream, allowed_streams=_allowed_go2rtc_streams(runtime)
        )
    except FrigateValidationError:
        return web.Response(status=404, text="Unknown stream")

    try:
        async with runtime.client.async_open_go2rtc_ws(mode, clean_stream) as upstream_ws:
            ws_client = web.WebSocketResponse(
                heartbeat=WS_HEARTBEAT_SECONDS,
                max_msg_size=MAX_WS_MESSAGE_BYTES,
            )
            await ws_client.prepare(request)
            try:
                await _relay_websockets(ws_client, upstream_ws)
            except Exception as err:  # noqa: BLE001
                _LOGGER.debug("go2rtc %s WS relay terminated: %s", mode, err)
            return ws_client
    except FrigateNotFoundError:
        return web.Response(status=404, text="Stream not found")
    except FrigateApiError as err:
        _LOGGER.warning("Upstream Frigate go2rtc %s WS error: %s", mode, err)
        return web.Response(status=502, text="Upstream Frigate media error")


class FrigateGo2RtcWebRtcWsView(HomeAssistantView):
    """HMAC-authenticated WebSocket relay view for go2rtc WebRTC signaling."""

    url = "/api/frigate_station/webrtc/{stream}/ws"
    name = "api:frigate_station:webrtc_ws"
    requires_auth = False  # Validated via HMAC-SHA256 signed query parameters

    async def get(self, request: web.Request, stream: str) -> web.StreamResponse:
        """Upgrade client WebSocket and relay frames to go2rtc WebRTC WS."""
        return await _handle_go2rtc_ws_relay(request, stream, "webrtc")


class FrigateGo2RtcMseWsView(HomeAssistantView):
    """HMAC-authenticated WebSocket relay view for go2rtc MSE fMP4 live streaming."""

    url = "/api/frigate_station/mse/{stream}/ws"
    name = "api:frigate_station:mse_ws"
    requires_auth = False  # Validated via HMAC-SHA256 signed query parameters

    async def get(self, request: web.Request, stream: str) -> web.StreamResponse:
        """Upgrade client WebSocket and relay frames to go2rtc MSE WS."""
        return await _handle_go2rtc_ws_relay(request, stream, "mse")


def async_register_views(hass: HomeAssistant) -> None:
    """Register HTTP proxy views once per HA instance."""
    hass.http.register_view(FrigateSnapshotView())
    hass.http.register_view(FrigateEventMediaView())
    hass.http.register_view(FrigateExportDownloadView())
    hass.http.register_view(FrigateVodProxyView())
    hass.http.register_view(FrigateGo2RtcWebRtcView())
    hass.http.register_view(FrigateGo2RtcWebRtcWsView())
    hass.http.register_view(FrigateGo2RtcMseWsView())
