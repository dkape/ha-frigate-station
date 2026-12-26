"""Async Frigate 0.18 REST API client with input validation and circuit breaker."""

from __future__ import annotations

import asyncio
import math
import time
from collections.abc import AsyncIterator, Iterable
from contextlib import asynccontextmanager
from dataclasses import dataclass
from pathlib import PurePosixPath
from typing import Any, Literal, cast
from urllib.parse import quote, urlparse

import aiohttp

from .const import (
    ALLOWED_CAMERA_STATE_FEATURES,
    ALLOWED_UPSTREAM_PREFIXES,
    ALLOWED_UPSTREAM_RESPONSE_HEADERS,
    BIRDSEYE_MODES,
    DEFAULT_TIMEOUT_SECONDS,
    EXPORT_CACHE_TTL_SECONDS,
    GO2RTC_STREAMS_CACHE_TTL_SECONDS,
    MAX_EXPORT_DURATION_SECONDS,
    MAX_EXPORT_NAME_LENGTH,
    MAX_EXPORTS_DELETE_BATCH,
    MAX_PLAYLIST_BYTES,
    MAX_RECORDING_WINDOW_SECONDS,
    MAX_SDP_BYTES,
    MAX_SEARCH_QUERY_LENGTH,
    MAX_VOD_WINDOW_SECONDS,
    MAX_WS_MESSAGE_BYTES,
    NUMERIC_CAMERA_FEATURES,
    PTZ_ACTIONS,
    SAFE_EXPORT_FILENAME_RE,
    SAFE_ID_RE,
    SAFE_MQTT_PREFIX_RE,
    SAFE_PTZ_PRESET_RE,
    SAFE_RANGE_HEADER_RE,
    SAFE_VOD_PLAYLIST_RE,
    SAFE_VOD_SEGMENT_RE,
    STREAM_CHUNK_SIZE,
    STREAM_SOCK_CONNECT_TIMEOUT,
    STREAM_SOCK_READ_TIMEOUT,
    WS_HEARTBEAT_SECONDS,
)
from .models import (
    FrigateConfigSummary,
    FrigateEvent,
    FrigateExport,
    FrigateReview,
    FrigateSearchResult,
    FrigateStats,
    parse_config_summary,
    parse_event,
    parse_export,
    parse_review,
    parse_stats,
)


class FrigateApiError(Exception):
    """Base error for Frigate API failures."""


class FrigateAuthError(FrigateApiError):
    """Raised on 401/403 authentication failures."""


class FrigateConnectionError(FrigateApiError):
    """Raised when Frigate is unreachable or times out."""


class FrigateValidationError(FrigateApiError):
    """Raised when an input parameter fails validation."""


class FrigateCircuitOpenError(FrigateConnectionError):
    """Raised when the circuit breaker is open."""


class FrigateNotFoundError(FrigateApiError):
    """Raised when Frigate returns 404 Not Found."""


class FrigatePayloadTooLargeError(FrigateApiError):
    """Raised when a bounded upstream payload exceeds its size limit."""


def validate_base_url(url: str) -> str:
    """Validate and normalize a Frigate base URL."""
    cleaned = url.strip().rstrip("/")
    parsed = urlparse(cleaned)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise FrigateValidationError(
            "Base URL must use http:// or https:// and include a valid host."
        )
    if parsed.username or parsed.password:
        raise FrigateValidationError(
            "Base URL must not embed credentials; use the token field instead."
        )
    return cleaned


def validate_identifier(value: str, field: str = "id") -> str:
    """Validate an identifier against path traversal and injection."""
    if not isinstance(value, str) or not SAFE_ID_RE.fullmatch(value) or ".." in value:
        raise FrigateValidationError(f"Invalid {field}: {value!r}")
    return value


def validate_ptz_preset(value: str) -> str:
    """Validate an ONVIF PTZ preset name (allows spaces, blocks traversal/control chars)."""
    if not isinstance(value, str):
        raise FrigateValidationError(f"Invalid preset: {value!r}")
    cleaned = value.strip()
    if (
        not cleaned
        or ".." in cleaned
        or any(ord(ch) < 32 or ord(ch) == 127 for ch in cleaned)
        or not SAFE_PTZ_PRESET_RE.fullmatch(cleaned)
    ):
        raise FrigateValidationError(f"Invalid preset: {value!r}")
    return cleaned


def extract_stream_capabilities(
    streams_payload: dict[str, Any],
    stream_name: str,
    fallback_audio: bool = False,
) -> dict[str, Any]:
    """Derive video, audio codec, MSE compatibility, and 2-way audio support from go2rtc."""
    stream_entry = streams_payload.get(stream_name)
    if not isinstance(stream_entry, dict):
        return {
            "video": True,
            "audio": fallback_audio,
            "audio_codec": None,
            "two_way_audio": False,
            "mse_audio_supported": False,
        }

    producers = stream_entry.get("producers")
    if not isinstance(producers, list) or not producers:
        return {
            "video": True,
            "audio": fallback_audio,
            "audio_codec": None,
            "two_way_audio": False,
            "mse_audio_supported": False,
        }

    medias: list[str] = []
    for prod in producers:
        if isinstance(prod, dict) and isinstance(prod.get("medias"), list):
            for item in prod["medias"]:
                if isinstance(item, str) and item.strip():
                    medias.append(item.strip())

    if not medias:
        return {
            "video": True,
            "audio": fallback_audio,
            "audio_codec": None,
            "two_way_audio": False,
            "mse_audio_supported": False,
        }

    has_video = False
    has_audio = False
    audio_codec: str | None = None
    two_way_audio = False
    mse_audio_supported = False

    for media in medias:
        parts = [part.strip() for part in media.split(",") if part.strip()]
        if not parts:
            continue
        kind = parts[0].lower()
        if kind == "video":
            has_video = True
        elif kind == "audio":
            has_audio = True
            lower_parts = [p.lower() for p in parts[1:]]
            if any(d in {"sendonly", "sendrecv"} for d in lower_parts):
                two_way_audio = True
            codec_candidates = [
                p for p in parts[1:] if p.lower() not in {"recvonly", "sendonly", "sendrecv"}
            ]
            if codec_candidates:
                codec = codec_candidates[0]
                if audio_codec is None:
                    audio_codec = codec
                codec_lower = codec.lower()
                if any(tok in codec_lower for tok in ("aac", "mp4a", "opus", "mpeg4-generic")):
                    mse_audio_supported = True
                    audio_codec = codec

    return {
        "video": has_video,
        "audio": has_audio,
        "audio_codec": audio_codec,
        "two_way_audio": two_way_audio,
        "mse_audio_supported": mse_audio_supported,
    }


def validate_mqtt_prefix(value: str) -> str:
    """Validate an MQTT topic prefix (no wildcards +, #, / or whitespace)."""
    if not isinstance(value, str) or not SAFE_MQTT_PREFIX_RE.fullmatch(value):
        raise FrigateValidationError(f"Invalid MQTT topic prefix: {value!r}")
    return value


def validate_camera(
    camera: str,
    allowed_cameras: Iterable[str] | None = None,
) -> str:
    """Validate a camera name against syntax rules and optional allowlist."""
    cleaned = validate_identifier(camera, field="camera")
    if allowed_cameras is not None and cleaned not in set(allowed_cameras):
        raise FrigateValidationError(f"Unknown or disallowed camera: {cleaned}")
    return cleaned


def validate_sub_label(value: Any) -> str:
    """Validate a Frigate sub_label filter against length, commas, and control characters."""
    if not isinstance(value, str):
        raise FrigateValidationError("Invalid sub_label: must be a string")
    cleaned = value.strip()
    if not cleaned or len(cleaned) > 128:
        raise FrigateValidationError("Invalid sub_label: length must be 1..128")
    if "," in cleaned or any(ord(ch) < 32 or ord(ch) == 127 for ch in cleaned):
        raise FrigateValidationError("Invalid sub_label: disallowed characters")
    return cleaned


_FORBIDDEN_PATH_TOKENS = ("..", "\\", "?", "#", "@", "%2e", "%2E", "%2f", "%2F", "%5c", "%5C")


def validate_upstream_path(
    path: str,
    allowed_prefixes: tuple[str, ...] = ALLOWED_UPSTREAM_PREFIXES,
) -> str:
    """Validate an upstream Frigate path against traversal, smuggling, and SSRF."""
    if not isinstance(path, str) or not path.startswith(allowed_prefixes):
        raise FrigateValidationError(f"Unsupported upstream path: {path!r}")
    if any(ord(ch) < 32 or ord(ch) == 127 for ch in path):
        raise FrigateValidationError("Upstream path contains control characters.")
    if any(token in path for token in _FORBIDDEN_PATH_TOKENS):
        raise FrigateValidationError(f"Unsafe upstream path: {path!r}")
    return path


def validate_range_header(value: str | None) -> str | None:
    """Validate a single-byte-range HTTP Range header (rejects multipart ranges)."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise FrigateValidationError("Invalid Range header type.")
    cleaned = value.strip()
    if not cleaned:
        return None
    if not SAFE_RANGE_HEADER_RE.fullmatch(cleaned):
        raise FrigateValidationError(f"Invalid or unsupported Range header: {cleaned!r}")
    spec = cleaned.removeprefix("bytes=")
    start_str, end_str = spec.split("-", 1)
    if start_str and end_str:
        if int(start_str) > int(end_str):
            raise FrigateValidationError("Invalid Range header: start > end.")
    elif not start_str and end_str and int(end_str) <= 0:
        raise FrigateValidationError("Invalid Range header: suffix length must be > 0.")
    return cleaned


def validate_export_video_path(video_path: str) -> str:
    """Validate an export's video_path and return its safe .mp4 filename."""
    if not isinstance(video_path, str) or not video_path.startswith("/media/frigate/exports/"):
        raise FrigateValidationError(f"Invalid export video_path: {video_path!r}")
    if ".." in video_path or "\\" in video_path or any(ord(ch) < 32 or ord(ch) == 127 for ch in video_path):
        raise FrigateValidationError(f"Unsafe export video_path: {video_path!r}")
    filename = PurePosixPath(video_path).name
    if not SAFE_EXPORT_FILENAME_RE.fullmatch(filename):
        raise FrigateValidationError(f"Invalid export filename: {filename!r}")
    return filename


def validate_vod_window(
    start: str | float | int,
    end: str | float | int,
) -> tuple[int, int]:
    """Validate a VOD start/end Unix timestamp window (positive and <= 7 days)."""
    try:
        start_f = float(start)
        end_f = float(end)
    except (TypeError, ValueError) as err:
        raise FrigateValidationError("Invalid VOD timestamp.") from err

    if not math.isfinite(start_f) or not math.isfinite(end_f):
        raise FrigateValidationError("VOD timestamps must be finite.")

    start_ts = int(start_f)
    end_ts = int(end_f)
    if start_ts <= 0 or end_ts <= 0 or start_ts >= end_ts:
        raise FrigateValidationError("VOD window must have 0 < start < end.")
    if (end_ts - start_ts) > MAX_VOD_WINDOW_SECONDS:
        raise FrigateValidationError("VOD window exceeds maximum allowed duration.")
    return start_ts, end_ts


def validate_vod_asset(asset: str) -> tuple[str, Literal["playlist", "segment"]]:
    """Validate a VOD HLS playlist or segment filename against traversal/injection."""
    if not isinstance(asset, str) or not asset:
        raise FrigateValidationError("Invalid VOD asset.")
    if any(tok in asset for tok in ("/", "\\", "..", "?", "#")) or any(
        ord(ch) < 32 or ord(ch) == 127 for ch in asset
    ):
        raise FrigateValidationError(f"Unsafe VOD asset: {asset!r}")
    if SAFE_VOD_PLAYLIST_RE.fullmatch(asset):
        return asset, "playlist"
    if SAFE_VOD_SEGMENT_RE.fullmatch(asset):
        return asset, "segment"
    raise FrigateValidationError(f"Unsupported VOD asset: {asset!r}")


def validate_go2rtc_stream(
    stream: str,
    allowed_streams: Iterable[str] | None = None,
) -> str:
    """Validate a go2rtc stream name against syntax rules and optional allowlist."""
    cleaned = validate_identifier(stream, field="stream")
    if allowed_streams is not None and cleaned not in set(allowed_streams):
        raise FrigateValidationError(f"Unknown or disallowed go2rtc stream: {cleaned}")
    return cleaned


@dataclass(slots=True)
class UpstreamMediaStream:
    """Streaming handle wrapping an open aiohttp upstream media response."""

    status: int
    headers: dict[str, str]
    content_type: str
    _response: Any

    async def iter_chunks(
        self, chunk_size: int = STREAM_CHUNK_SIZE
    ) -> AsyncIterator[bytes]:
        """Yield non-empty chunks from the upstream response without full buffering."""
        async for chunk in self._response.content.iter_chunked(chunk_size):
            if chunk:
                yield chunk


@dataclass(slots=True)
class CircuitBreaker:
    """Simple async-safe circuit breaker for upstream Frigate calls."""

    failure_threshold: int = 5
    recovery_timeout: float = 30.0
    _failure_count: int = 0
    _opened_at: float | None = None

    def ensure_closed(self, now: float | None = None) -> None:
        """Raise FrigateCircuitOpenError if breaker is currently open."""
        if self._opened_at is None:
            return
        current = time.monotonic() if now is None else now
        if current - self._opened_at >= self.recovery_timeout:
            self._opened_at = None
            self._failure_count = 0
            return
        raise FrigateCircuitOpenError("Frigate API circuit breaker is open.")

    def record_success(self) -> None:
        """Reset failure counters on a successful call."""
        self._failure_count = 0
        self._opened_at = None

    def record_failure(self, now: float | None = None) -> None:
        """Increment failure counter and open circuit if threshold is reached."""
        self._failure_count += 1
        if self._failure_count >= self.failure_threshold:
            self._opened_at = time.monotonic() if now is None else now


class FrigateApiClient:
    """Typed async client for Frigate 0.18 HTTP API."""

    def __init__(
        self,
        session: aiohttp.ClientSession,
        base_url: str,
        *,
        token: str | None = None,
        verify_ssl: bool = True,
        timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS,
        max_retries: int = 2,
    ) -> None:
        self._session = session
        self._base_url = validate_base_url(base_url)
        self._token = token.strip() if token else None
        self._verify_ssl = verify_ssl
        self._timeout = aiohttp.ClientTimeout(total=timeout_seconds)
        self._max_retries = max(0, max_retries)
        self._breaker = CircuitBreaker()
        self._exports_cache: dict[str, FrigateExport] = {}
        self._exports_cached_at: float = 0.0
        self._exports_lock = asyncio.Lock()
        self._go2rtc_streams_cache: dict[str, Any] = {}
        self._go2rtc_streams_cached_at: float = 0.0
        self._go2rtc_lock = asyncio.Lock()

    @property
    def base_url(self) -> str:
        """Return normalized Frigate base URL."""
        return self._base_url

    def _headers(self) -> dict[str, str]:
        headers = {"Accept": "application/json"}
        if self._token:
            headers["Authorization"] = f"Bearer {self._token}"
        return headers

    async def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, Any] | None = None,
        json_body: dict[str, Any] | None = None,
        expect_json: bool = True,
    ) -> Any:
        if not path.startswith("/api/"):
            raise FrigateValidationError(f"Unsupported upstream path: {path}")
        if ".." in path or "\\" in path:
            raise FrigateValidationError(f"Unsafe upstream path: {path}")

        self._breaker.ensure_closed()
        url = f"{self._base_url}{path}"
        last_exc: Exception | None = None

        for attempt in range(self._max_retries + 1):
            try:
                async with self._session.request(
                    method,
                    url,
                    params=params,
                    json=json_body,
                    headers=self._headers(),
                    timeout=self._timeout,
                    ssl=self._verify_ssl,
                    allow_redirects=False,
                ) as resp:
                    if resp.status in (401, 403):
                        raise FrigateAuthError(
                            f"Frigate authentication failed (HTTP {resp.status})."
                        )
                    if 300 <= resp.status < 400:
                        raise FrigateApiError(
                            f"Unexpected redirect from Frigate (HTTP {resp.status}) on {path}"
                        )
                    if resp.status in (502, 503, 504) and attempt < self._max_retries:
                        self._breaker.record_failure()
                        await asyncio.sleep(0.2 * (2**attempt))
                        continue
                    if resp.status == 404:
                        body = await resp.text()
                        raise FrigateNotFoundError(
                            f"Frigate API HTTP 404 on {path}: {body[:200]}"
                        )
                    if resp.status >= 400:
                        body = await resp.text()
                        raise FrigateApiError(
                            f"Frigate API HTTP {resp.status} on {path}: {body[:200]}"
                        )

                    self._breaker.record_success()
                    if not expect_json:
                        content = await resp.read()
                        content_type = resp.headers.get(
                            "Content-Type", "application/octet-stream"
                        )
                        return content, content_type

                    if resp.content_type == "text/plain":
                        return await resp.text()
                    return await resp.json()
            except (FrigateAuthError, FrigateValidationError):
                raise
            except FrigateApiError as err:
                last_exc = err
                if attempt >= self._max_retries:
                    raise
            except (aiohttp.ClientError, TimeoutError) as err:
                self._breaker.record_failure()
                last_exc = err
                if attempt < self._max_retries:
                    await asyncio.sleep(0.2 * (2**attempt))
                    continue
                raise FrigateConnectionError(
                    f"Failed to connect to Frigate at {self._base_url}: {err}"
                ) from err

        raise FrigateConnectionError(f"Frigate request failed: {last_exc}")

    async def async_get_version(self) -> str:
        """Fetch Frigate version string."""
        res = await self._request("GET", "/api/version")
        return str(res).strip()

    async def async_get_stats(self) -> FrigateStats:
        """Fetch Frigate runtime stats."""
        raw = await self._request("GET", "/api/stats")
        if not isinstance(raw, dict):
            raise FrigateApiError("Unexpected /api/stats payload type.")
        return parse_stats(raw)

    async def async_get_config(
        self, *, include_stats: bool = False
    ) -> FrigateConfigSummary:
        """Fetch and sanitize Frigate configuration."""
        raw = await self._request("GET", "/api/config")
        if not isinstance(raw, dict):
            raise FrigateApiError("Unexpected /api/config payload type.")
        version = await self.async_get_version()
        stats = await self.async_get_stats() if include_stats else None
        return parse_config_summary(raw, version=version, stats=stats)

    async def async_get_events(
        self,
        *,
        cameras: list[str] | None = None,
        labels: list[str] | None = None,
        zones: list[str] | None = None,
        sub_labels: list[str] | None = None,
        has_clip: bool | None = None,
        has_snapshot: bool | None = None,
        after: float | None = None,
        before: float | None = None,
        limit: int = 50,
    ) -> list[FrigateEvent]:
        """Query Frigate events with validated filters."""
        params: dict[str, Any] = {"limit": max(1, min(int(limit), 200))}
        if cameras:
            params["cameras"] = ",".join(validate_identifier(c, "camera") for c in cameras)
        if labels:
            params["labels"] = ",".join(validate_identifier(lbl, "label") for lbl in labels)
        if zones:
            params["zones"] = ",".join(validate_identifier(z, "zone") for z in zones)
        if sub_labels:
            params["sub_labels"] = ",".join(validate_sub_label(s) for s in sub_labels)
        if has_clip is not None:
            params["has_clip"] = 1 if has_clip else 0
        if has_snapshot is not None:
            params["has_snapshot"] = 1 if has_snapshot else 0
        if after is not None:
            after_f = float(after)
            if not math.isfinite(after_f):
                raise FrigateValidationError("after timestamp must be finite.")
            params["after"] = after_f
        if before is not None:
            before_f = float(before)
            if not math.isfinite(before_f):
                raise FrigateValidationError("before timestamp must be finite.")
            params["before"] = before_f
        if "after" in params and "before" in params and params["after"] > params["before"]:
            raise FrigateValidationError("after timestamp must be <= before timestamp.")

        raw = await self._request("GET", "/api/events", params=params)
        if not isinstance(raw, list):
            raise FrigateApiError("Unexpected /api/events payload type.")
        return [parse_event(item) for item in raw if isinstance(item, dict)]

    async def async_set_event_retain(self, event_id: str, retain: bool) -> None:
        """Protect or unprotect an event from Frigate retention cleanup."""
        clean_id = validate_identifier(event_id, "event_id")
        method = "POST" if retain else "DELETE"
        await self._request("POST" if method == "POST" else "DELETE", f"/api/events/{clean_id}/retain")

    async def async_get_reviews(
        self,
        *,
        cameras: list[str] | None = None,
        severity: str | None = None,
        reviewed: bool | None = None,
        after: float | None = None,
        before: float | None = None,
        limit: int = 50,
    ) -> list[FrigateReview]:
        """Query Frigate 0.18 review items."""
        params: dict[str, Any] = {"limit": max(1, min(int(limit), 200))}
        if cameras:
            params["cameras"] = ",".join(validate_identifier(c, "camera") for c in cameras)
        if severity in {"alert", "detection"}:
            params["severity"] = severity
        if reviewed is not None:
            params["reviewed"] = 1 if reviewed else 0
        if after is not None:
            after_f = float(after)
            if not math.isfinite(after_f):
                raise FrigateValidationError("after timestamp must be finite.")
            params["after"] = after_f
        if before is not None:
            before_f = float(before)
            if not math.isfinite(before_f):
                raise FrigateValidationError("before timestamp must be finite.")
            params["before"] = before_f
        if "after" in params and "before" in params and params["after"] > params["before"]:
            raise FrigateValidationError("after timestamp must be <= before timestamp.")

        raw = await self._request("GET", "/api/review", params=params)
        if not isinstance(raw, list):
            raise FrigateApiError("Unexpected /api/review payload type.")
        return [parse_review(item) for item in raw if isinstance(item, dict)]

    async def async_mark_reviewed(
        self, review_ids: list[str], *, reviewed: bool = True
    ) -> None:
        """Mark review items as reviewed or unreviewed."""
        clean_ids = [validate_identifier(rid, "review_id") for rid in review_ids]
        if not clean_ids:
            return
        await self._request(
            "POST",
            "/api/reviews/viewed",
            json_body={"ids": clean_ids, "reviewed": bool(reviewed)},
        )

    async def async_get_ptz_info(self, camera: str) -> dict[str, Any]:
        """Fetch ONVIF PTZ capabilities and presets for a camera."""
        clean_cam = validate_identifier(camera, "camera")
        raw = await self._request("GET", f"/api/{clean_cam}/ptz/info")
        return raw if isinstance(raw, dict) else {}

    async def async_get_go2rtc_streams(self) -> dict[str, Any]:
        """Fetch live go2rtc stream producer metadata with a short 15s TTL cache."""
        now = time.monotonic()
        if (
            self._go2rtc_streams_cache
            and (now - self._go2rtc_streams_cached_at) < GO2RTC_STREAMS_CACHE_TTL_SECONDS
        ):
            return self._go2rtc_streams_cache

        async with self._go2rtc_lock:
            now_locked = time.monotonic()
            if (
                self._go2rtc_streams_cache
                and (now_locked - self._go2rtc_streams_cached_at)
                < GO2RTC_STREAMS_CACHE_TTL_SECONDS
            ):
                return self._go2rtc_streams_cache
            raw = await self._request("GET", "/api/go2rtc/streams")
            if isinstance(raw, dict):
                self._go2rtc_streams_cache = raw
                self._go2rtc_streams_cached_at = time.monotonic()
                return raw
            return {}

    async def async_get_recording_segments(
        self,
        camera: str,
        *,
        after: float,
        before: float,
    ) -> list[dict[str, Any]]:
        """Fetch 24/7 recording segments for a camera within a bounded time window."""
        clean_cam = validate_identifier(camera, "camera")
        start = float(after)
        end = float(before)
        if start >= end or (end - start) > MAX_RECORDING_WINDOW_SECONDS:
            raise FrigateValidationError(
                "Invalid recording time range (must be positive and <= 7 days)."
            )
        raw = await self._request(
            "GET",
            f"/api/{clean_cam}/recordings",
            params={"after": start, "before": end},
        )
        if not isinstance(raw, list):
            raise FrigateApiError("Unexpected /recordings payload type.")
        segments: list[dict[str, Any]] = []
        for seg in raw:
            if not isinstance(seg, dict):
                continue
            segments.append(
                {
                    "id": str(seg.get("id", "")),
                    "start_time": float(seg.get("start_time") or 0.0),
                    "end_time": float(seg.get("end_time") or 0.0),
                    "duration": float(seg.get("duration") or 0.0),
                    "motion": int(seg.get("motion") or 0),
                    "objects": int(seg.get("objects") or 0),
                    "events": int(seg.get("events") or 0),
                }
            )
        return segments

    async def async_send_ptz_command(
        self,
        camera: str,
        action: str,
        *,
        direction: str | None = None,
        speed: float | None = None,
        preset: str | None = None,
    ) -> None:
        """Send an allowlisted ONVIF PTZ command to Frigate."""
        clean_cam = validate_identifier(camera, "camera")
        if action not in PTZ_ACTIONS:
            raise FrigateValidationError(f"Unsupported PTZ action: {action!r}")

        if action == "stop":
            cmd = "stop"
        elif action == "move":
            if direction not in {"up", "down", "left", "right"}:
                raise FrigateValidationError(f"Invalid PTZ move direction: {direction!r}")
            cmd = f"move_{direction}"
        elif action == "zoom":
            if direction not in {"in", "out"}:
                raise FrigateValidationError(f"Invalid PTZ zoom direction: {direction!r}")
            cmd = f"zoom_{direction}"
        else:
            if not preset:
                raise FrigateValidationError("PTZ preset name is required.")
            clean_preset = validate_ptz_preset(preset)
            cmd = f"preset_{quote(clean_preset, safe='')}"

        params: dict[str, Any] = {}
        if speed is not None:
            params["speed"] = max(0.1, min(float(speed), 1.0))

        await self._request("POST", f"/api/{clean_cam}/ptz/{cmd}", params=params or None)

    async def async_restart(self) -> dict[str, Any]:
        """Request Frigate service restart via POST /api/restart."""
        raw = await self._request("POST", "/api/restart")
        return raw if isinstance(raw, dict) else {"success": True}

    async def async_create_manual_event(
        self,
        camera: str,
        label: str = "manual",
        *,
        sub_label: str | None = None,
        score: float = 1.0,
        duration: int | None = 30,
        include_recording: bool = False,
        draw: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Create a manual event/snapshot via POST /api/events/{camera}/{label}/create."""
        clean_cam = validate_identifier(camera, "camera")
        clean_label = validate_identifier(label, "label")
        body: dict[str, Any] = {
            "score": max(0.0, min(float(score), 1.0)),
            "include_recording": bool(include_recording),
        }
        if sub_label is not None:
            body["sub_label"] = validate_sub_label(sub_label)
        if duration is not None:
            body["duration"] = max(1, min(int(duration), 3600))
        if draw is not None:
            body["draw"] = draw
        raw = await self._request(
            "POST",
            f"/api/events/{clean_cam}/{clean_label}/create",
            json_body=body,
        )
        return raw if isinstance(raw, dict) else {"success": True}

    async def async_get_classification_attributes(self) -> dict[str, list[str]]:
        """Fetch custom classification attributes grouped by model from Frigate."""
        raw = await self._request(
            "GET",
            "/api/classification/attributes",
            params={"group_by_model": "true"},
        )
        if not isinstance(raw, dict):
            return {}
        return {
            str(model): [str(attr) for attr in attrs]
            for model, attrs in raw.items()
            if isinstance(attrs, (list, tuple))
        }

    async def async_delete_event(self, event_id: str) -> None:
        """Delete a Frigate event (caller must enforce admin RBAC)."""
        clean_id = validate_identifier(event_id, "event_id")
        await self._request("DELETE", f"/api/events/{clean_id}")

    async def invalidate_exports_cache(self) -> None:
        """Invalidate the cached exports metadata."""
        async with self._exports_lock:
            self._exports_cache = {}
            self._exports_cached_at = 0.0

    async def async_set_camera_feature(
        self,
        camera: str,
        feature: str,
        value: str | int,
    ) -> dict[str, Any]:
        """Set a camera or global birdseye feature state via Frigate REST API."""
        if feature not in ALLOWED_CAMERA_STATE_FEATURES:
            raise FrigateValidationError(f"Unsupported camera feature: {feature!r}")

        if camera == "*":
            if feature not in {"birdseye", "birdseye_mode"}:
                raise FrigateValidationError(
                    f"Wildcard camera '*' is only allowed for birdseye features, not {feature!r}"
                )
            clean_cam = "*"
        else:
            clean_cam = validate_identifier(camera, "camera")

        if feature in NUMERIC_CAMERA_FEATURES:
            if isinstance(value, bool):
                raise FrigateValidationError(
                    f"Numeric value required for {feature!r}, got bool"
                )
            try:
                num_float = float(value)
            except (TypeError, ValueError) as err:
                raise FrigateValidationError(
                    f"Invalid numeric value {value!r} for {feature!r}"
                ) from err
            if not math.isfinite(num_float):
                raise FrigateValidationError(
                    f"Non-finite numeric value {value!r} for {feature!r}"
                )
            int_val = int(round(num_float))
            min_val, max_val = NUMERIC_CAMERA_FEATURES[feature]
            if int_val < min_val or int_val > max_val:
                raise FrigateValidationError(
                    f"Value {int_val} for {feature!r} outside {min_val}..{max_val}"
                )
            normalized_val = str(int_val)
        else:
            normalized_val = str(value).strip().upper()
            if feature == "birdseye_mode":
                if normalized_val not in BIRDSEYE_MODES:
                    raise FrigateValidationError(
                        f"Invalid birdseye_mode value: {value!r}"
                    )
            elif normalized_val not in {"ON", "OFF"}:
                raise FrigateValidationError(
                    f"Invalid toggle state {value!r} for {feature!r}; expected ON or OFF"
                )

        raw = await self._request(
            "PUT",
            f"/api/camera/{clean_cam}/set/{feature}",
            json_body={"value": normalized_val},
        )
        return raw if isinstance(raw, dict) else {"value": normalized_val}

    async def async_create_export(
        self,
        camera: str,
        start_time: float,
        end_time: float,
        *,
        source: str = "recordings",
        name: str | None = None,
        export_case_id: str | None = None,
        chapters: str | None = None,
    ) -> dict[str, Any]:
        """Request a new Frigate clip export (caller must enforce disk policy first)."""
        clean_cam = validate_identifier(camera, "camera")
        start = float(start_time)
        end = float(end_time)
        if (
            not math.isfinite(start)
            or not math.isfinite(end)
            or start <= 0
            or start >= end
            or (end - start) > MAX_EXPORT_DURATION_SECONDS
        ):
            raise FrigateValidationError(
                f"Invalid export time window (must be positive and <= {MAX_EXPORT_DURATION_SECONDS}s)."
            )
        if source not in {"recordings", "preview"}:
            raise FrigateValidationError(f"Unsupported export source: {source!r}")

        body: dict[str, Any] = {"source": source}
        if name is not None:
            clean_name = name.strip()
            if len(clean_name) > MAX_EXPORT_NAME_LENGTH or any(
                ord(ch) < 32 or ord(ch) == 127 for ch in clean_name
            ):
                raise FrigateValidationError("Invalid export name.")
            if clean_name:
                body["name"] = clean_name
        if export_case_id is not None:
            clean_case = validate_identifier(export_case_id, "export_case_id")
            if len(clean_case) > 30:
                raise FrigateValidationError("export_case_id must be <= 30 characters.")
            body["export_case_id"] = clean_case
        if chapters is not None:
            if chapters not in {"none", "recording_segments", "review_items"}:
                raise FrigateValidationError(f"Unsupported chapters mode: {chapters!r}")
            body["chapters"] = chapters

        raw = await self._request(
            "POST",
            f"/api/export/{clean_cam}/start/{start}/{end}",
            json_body=body,
        )
        await self.invalidate_exports_cache()
        if not isinstance(raw, dict):
            raise FrigateApiError("Unexpected /api/export response payload.")
        if raw.get("success") is False:
            raise FrigateApiError(
                str(raw.get("message") or "Frigate rejected export creation.")
            )
        return raw

    async def async_delete_exports(self, export_ids: list[str]) -> list[str]:
        """Delete one or more Frigate exports (caller must enforce admin RBAC)."""
        if not export_ids or len(export_ids) > MAX_EXPORTS_DELETE_BATCH:
            raise FrigateValidationError(
                f"export_ids must contain between 1 and {MAX_EXPORTS_DELETE_BATCH} items."
            )
        clean_ids = list(
            dict.fromkeys(validate_identifier(eid, "export_id") for eid in export_ids)
        )
        await self._request(
            "POST",
            "/api/exports/delete",
            json_body={"ids": clean_ids},
        )
        await self.invalidate_exports_cache()
        return clean_ids

    async def async_search_events(
        self,
        query: str,
        *,
        search_type: str = "thumbnail",
        cameras: Iterable[str] | None = None,
        labels: Iterable[str] | None = None,
        zones: Iterable[str] | None = None,
        sub_labels: Iterable[str] | None = None,
        after: float | None = None,
        before: float | None = None,
        min_score: float | None = None,
        limit: int = 25,
        offset: int = 0,
    ) -> list[FrigateSearchResult]:
        """Run semantic/CLIP event search against Frigate /api/events/search."""
        if not isinstance(query, str):
            raise FrigateValidationError("Search query must be a string.")
        clean_query = query.strip()
        if (
            not clean_query
            or len(clean_query) > MAX_SEARCH_QUERY_LENGTH
            or any(ord(ch) < 32 or ord(ch) == 127 for ch in clean_query)
        ):
            raise FrigateValidationError("Invalid semantic search query.")
        if search_type not in {"thumbnail", "description"}:
            raise FrigateValidationError(f"Unsupported search_type: {search_type!r}")

        bounded_limit = max(1, min(int(limit), 100))
        bounded_offset = max(0, min(int(offset), 1000))
        params: dict[str, Any] = {
            "query": clean_query,
            "search_type": search_type,
            "limit": bounded_limit,
            "offset": bounded_offset,
            "include_thumbnails": 1,
        }
        if cameras:
            params["cameras"] = ",".join(
                validate_identifier(c, "camera") for c in cameras
            )
        if labels:
            params["labels"] = ",".join(
                validate_identifier(lbl, "label") for lbl in labels
            )
        if zones:
            params["zones"] = ",".join(validate_identifier(z, "zone") for z in zones)
        if sub_labels:
            params["sub_labels"] = ",".join(validate_sub_label(s) for s in sub_labels)
        if after is not None:
            after_f = float(after)
            if not math.isfinite(after_f):
                raise FrigateValidationError("after timestamp must be finite.")
            params["after"] = after_f
        if before is not None:
            before_f = float(before)
            if not math.isfinite(before_f):
                raise FrigateValidationError("before timestamp must be finite.")
            params["before"] = before_f
        if "after" in params and "before" in params and params["after"] > params["before"]:
            raise FrigateValidationError("after timestamp must be <= before timestamp.")
        if min_score is not None:
            params["min_score"] = max(0.0, min(float(min_score), 1.0))

        raw = await self._request("GET", "/api/events/search", params=params)
        if not isinstance(raw, list):
            raise FrigateApiError("Unexpected /api/events/search payload type.")
        results: list[FrigateSearchResult] = []
        for item in raw:
            if not isinstance(item, dict):
                continue
            event = parse_event(item)
            raw_dist = item.get("search_distance")
            search_distance = (
                float(raw_dist) if isinstance(raw_dist, (int, float)) else None
            )
            raw_src = item.get("search_source")
            search_source = str(raw_src) if raw_src is not None else None
            results.append(
                FrigateSearchResult(
                    event=event,
                    search_distance=search_distance,
                    search_source=search_source,
                )
            )
        return results

    async def async_fetch_media(
        self,
        upstream_path: str,
        *,
        params: dict[str, Any] | None = None,
    ) -> tuple[bytes, str]:
        """Fetch binary media content from Frigate for authenticated proxy views."""
        return cast(
            tuple[bytes, str],
            await self._request(
                "GET",
                upstream_path,
                params=params,
                expect_json=False,
            ),
        )

    @asynccontextmanager
    async def async_open_media_stream(
        self,
        upstream_path: str,
        *,
        method: str = "GET",
        params: dict[str, Any] | None = None,
        range_header: str | None = None,
    ) -> AsyncIterator[UpstreamMediaStream]:
        """Open a non-buffering upstream media stream with Range and redirect protection."""
        clean_path = validate_upstream_path(upstream_path)
        clean_range = validate_range_header(range_header)
        if method not in {"GET", "HEAD"}:
            raise FrigateValidationError(f"Unsupported stream method: {method!r}")

        self._breaker.ensure_closed()
        url = f"{self._base_url}{clean_path}"
        headers: dict[str, str] = {}
        if self._token:
            headers["Authorization"] = f"Bearer {self._token}"
        if clean_range is not None:
            headers["Range"] = clean_range

        timeout = aiohttp.ClientTimeout(
            total=None,
            sock_connect=STREAM_SOCK_CONNECT_TIMEOUT,
            sock_read=STREAM_SOCK_READ_TIMEOUT,
        )

        try:
            async with self._session.request(
                method,
                url,
                params=params,
                headers=headers,
                timeout=timeout,
                ssl=self._verify_ssl,
                allow_redirects=False,
            ) as resp:
                if resp.status in (401, 403):
                    raise FrigateAuthError(
                        f"Frigate authentication failed (HTTP {resp.status})."
                    )
                if resp.status == 404:
                    raise FrigateNotFoundError(
                        f"Frigate resource not found: {clean_path}"
                    )
                if 300 <= resp.status < 400:
                    raise FrigateApiError(
                        f"Unexpected redirect from Frigate (HTTP {resp.status})"
                    )
                if resp.status >= 400 and resp.status != 416:
                    if resp.status >= 500:
                        self._breaker.record_failure()
                    raise FrigateApiError(
                        f"Frigate media stream HTTP {resp.status} on {clean_path}"
                    )

                if resp.status in (200, 206):
                    self._breaker.record_success()

                safe_headers: dict[str, str] = {}
                for header_name in ALLOWED_UPSTREAM_RESPONSE_HEADERS:
                    val = resp.headers.get(header_name)
                    if val is not None:
                        safe_headers[header_name] = val
                content_type = safe_headers.get(
                    "Content-Type", "application/octet-stream"
                )
                yield UpstreamMediaStream(
                    status=resp.status,
                    headers=safe_headers,
                    content_type=content_type,
                    _response=resp,
                )
        except (FrigateAuthError, FrigateNotFoundError, FrigateValidationError, FrigateApiError):
            raise
        except (aiohttp.ClientError, TimeoutError) as err:
            self._breaker.record_failure()
            raise FrigateConnectionError(
                f"Failed to stream from Frigate at {self._base_url}: {err}"
            ) from err

    async def async_get_exports(self) -> list[FrigateExport]:
        """Fetch all clip exports from Frigate and refresh the TTL cache."""
        raw = await self._request("GET", "/api/exports")
        if not isinstance(raw, list):
            raise FrigateApiError("Unexpected /api/exports payload type.")
        exports = [parse_export(item) for item in raw if isinstance(item, dict)]
        async with self._exports_lock:
            self._exports_cache = {
                exp.export_id: exp for exp in exports if exp.export_id
            }
            self._exports_cached_at = time.monotonic()
        return exports

    async def async_resolve_export(
        self,
        export_id: str,
        *,
        force_refresh: bool = False,
    ) -> FrigateExport | None:
        """Resolve an export by ID using a short-lived cache (15s TTL)."""
        clean_id = validate_identifier(export_id, "export_id")
        async with self._exports_lock:
            if (
                not force_refresh
                and self._exports_cached_at > 0
                and (time.monotonic() - self._exports_cached_at)
                < EXPORT_CACHE_TTL_SECONDS
            ):
                return self._exports_cache.get(clean_id)

        await self.async_get_exports()
        async with self._exports_lock:
            return self._exports_cache.get(clean_id)

    async def async_fetch_text_bounded(
        self,
        upstream_path: str,
        *,
        max_bytes: int = MAX_PLAYLIST_BYTES,
    ) -> tuple[str, str]:
        """Fetch a UTF-8 text payload (e.g. HLS playlist) with a strict byte limit."""
        buf = bytearray()
        async with self.async_open_media_stream(upstream_path, method="GET") as stream:
            async for chunk in stream.iter_chunks(STREAM_CHUNK_SIZE):
                buf.extend(chunk)
                if len(buf) > max_bytes:
                    raise FrigatePayloadTooLargeError(
                        f"Upstream text payload exceeds {max_bytes} bytes."
                    )
            content_type = stream.content_type

        try:
            return buf.decode("utf-8"), content_type
        except UnicodeDecodeError as err:
            raise FrigateApiError("Upstream text payload is not valid UTF-8.") from err

    def _ws_base_url(self) -> str:
        """Convert the HTTP(S) base URL to a WS(S) base URL."""
        if self._base_url.startswith("https://"):
            return "wss://" + self._base_url.removeprefix("https://")
        if self._base_url.startswith("http://"):
            # Internal LAN Frigate upstream uses plain HTTP/WS (https:// -> wss:// handled above).
            return "ws://" + self._base_url.removeprefix("http://")  # nosemgrep: javascript.lang.security.detect-insecure-websocket.detect-insecure-websocket
        raise FrigateValidationError(f"Unsupported base URL scheme: {self._base_url!r}")

    async def async_go2rtc_webrtc_offer(
        self,
        stream: str,
        payload: bytes,
        *,
        content_type: str,
    ) -> tuple[bytes, str, int]:
        """Forward a bounded WebRTC SDP/JSON offer to Frigate's go2rtc endpoint."""
        clean_stream = validate_go2rtc_stream(stream)
        ct = (
            content_type.split(";", 1)[0].strip().lower()
            if isinstance(content_type, str)
            else ""
        )
        if ct not in {"application/sdp", "application/json"}:
            raise FrigateValidationError(
                f"Unsupported WebRTC offer content type: {content_type!r}"
            )
        if not isinstance(payload, (bytes, bytearray)) or len(payload) == 0:
            raise FrigateValidationError("WebRTC offer payload must not be empty.")
        if len(payload) > MAX_SDP_BYTES:
            raise FrigatePayloadTooLargeError(
                f"WebRTC offer exceeds {MAX_SDP_BYTES} bytes."
            )

        self._breaker.ensure_closed()
        url = f"{self._base_url}/api/go2rtc/webrtc"
        headers: dict[str, str] = {"Content-Type": ct}
        if self._token:
            headers["Authorization"] = f"Bearer {self._token}"

        try:
            async with self._session.request(
                "POST",
                url,
                params={"src": clean_stream},
                data=bytes(payload),
                headers=headers,
                timeout=self._timeout,
                ssl=self._verify_ssl,
                allow_redirects=False,
            ) as resp:
                if resp.status in (401, 403):
                    raise FrigateAuthError(
                        f"Frigate authentication failed (HTTP {resp.status})."
                    )
                if resp.status == 404:
                    raise FrigateNotFoundError(
                        f"go2rtc stream not found: {clean_stream}"
                    )
                if 300 <= resp.status < 400:
                    raise FrigateApiError(
                        f"Unexpected redirect from Frigate (HTTP {resp.status})"
                    )
                if resp.status >= 400:
                    if resp.status >= 500:
                        self._breaker.record_failure()
                    raise FrigateApiError(
                        f"Frigate go2rtc WebRTC HTTP {resp.status} for {clean_stream}"
                    )

                content_obj = getattr(resp, "content", None)
                if content_obj is not None and hasattr(content_obj, "iter_chunked"):
                    buf = bytearray()
                    async for chunk in content_obj.iter_chunked(STREAM_CHUNK_SIZE):
                        buf.extend(chunk)
                        if len(buf) > MAX_SDP_BYTES:
                            raise FrigatePayloadTooLargeError(
                                f"WebRTC answer exceeds {MAX_SDP_BYTES} bytes."
                            )
                    answer_bytes = bytes(buf)
                else:
                    raw_answer = await resp.read()
                    if len(raw_answer) > MAX_SDP_BYTES:
                        raise FrigatePayloadTooLargeError(
                            f"WebRTC answer exceeds {MAX_SDP_BYTES} bytes."
                        )
                    answer_bytes = bytes(raw_answer)

                self._breaker.record_success()
                answer_ct = resp.headers.get("Content-Type", ct)
                return answer_bytes, answer_ct, resp.status
        except (
            FrigateAuthError,
            FrigateNotFoundError,
            FrigatePayloadTooLargeError,
            FrigateValidationError,
            FrigateApiError,
        ):
            raise
        except (aiohttp.ClientError, TimeoutError) as err:
            self._breaker.record_failure()
            raise FrigateConnectionError(
                f"Failed to send WebRTC offer to Frigate at {self._base_url}: {err}"
            ) from err

    @asynccontextmanager
    async def async_open_go2rtc_ws(
        self,
        mode: Literal["webrtc", "mse"],
        stream: str,
    ) -> AsyncIterator[Any]:
        """Open an authenticated upstream WebSocket to Frigate go2rtc (WebRTC/MSE)."""
        if mode not in {"webrtc", "mse"}:
            raise FrigateValidationError(f"Unsupported go2rtc WS mode: {mode!r}")
        clean_stream = validate_go2rtc_stream(stream)
        upstream_path = validate_upstream_path(f"/live/{mode}/api/ws")

        self._breaker.ensure_closed()
        ws_url = f"{self._ws_base_url()}{upstream_path}"
        headers: dict[str, str] = {}
        if self._token:
            headers["Authorization"] = f"Bearer {self._token}"

        try:
            async with self._session.ws_connect(
                ws_url,
                params={"src": clean_stream},
                headers=headers or None,
                heartbeat=WS_HEARTBEAT_SECONDS,
                max_msg_size=MAX_WS_MESSAGE_BYTES,
                ssl=self._verify_ssl,
            ) as ws:
                self._breaker.record_success()
                try:
                    yield ws
                finally:
                    if not getattr(ws, "closed", False):
                        await ws.close()
        except (FrigateAuthError, FrigateNotFoundError, FrigateValidationError, FrigateApiError):
            raise
        except (aiohttp.ClientError, TimeoutError) as err:
            self._breaker.record_failure()
            raise FrigateConnectionError(
                f"Failed to open go2rtc WebSocket to Frigate at {self._base_url}: {err}"
            ) from err
