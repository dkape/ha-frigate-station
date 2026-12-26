"""Camera platform for Frigate Station (full mode only)."""

from __future__ import annotations

import logging
from typing import Any, cast

from homeassistant.components.camera import (
    Camera,
    CameraEntityFeature,
    WebRTCAnswer,
    WebRTCError,
    WebRTCSendMessage,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .api import FrigateApiError
from .const import MODE_FULL
from .entity import (
    FrigateBirdseyeEntity,
    FrigateCameraEntity,
    build_unique_id,
    get_entry_runtime,
)

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Frigate Station camera entities in full mode."""
    runtime = get_entry_runtime(hass, entry)
    if runtime is None or runtime.operation_mode != MODE_FULL:
        return

    data = runtime.coordinator.data
    if data is None:
        return

    entities: list[Camera] = []
    for cam_name in sorted(data.config.cameras):
        entities.append(
            FrigateStationCamera(runtime.coordinator, entry.entry_id, runtime, cam_name)
        )

    if data.config.birdseye.enabled:
        entities.append(
            FrigateBirdseyeCamera(runtime.coordinator, entry.entry_id, runtime)
        )

    async_add_entities(entities)


class FrigateStationCamera(FrigateCameraEntity, Camera):
    """Live Frigate camera entity with snapshot and go2rtc WebRTC support."""

    _attr_name = None
    _attr_supported_features = CameraEntityFeature.STREAM

    def __init__(
        self,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
        camera_name: str,
    ) -> None:
        FrigateCameraEntity.__init__(
            self,
            coordinator,
            entry_id,
            runtime,
            camera_name,
            listen_keys=frozenset({"enabled", "motion", "recordings", "detect"}),
        )
        Camera.__init__(self)
        self._attr_unique_id = build_unique_id(entry_id, "cam", camera_name, "camera")

    @property
    def is_on(self) -> bool:
        meta = self._camera_meta
        return bool(meta and meta.enabled)

    @property
    def is_recording(self) -> bool:
        meta = self._camera_meta
        return bool(meta and meta.record_enabled)

    @property
    def motion_detection_enabled(self) -> bool:
        meta = self._camera_meta
        return bool(meta and meta.motion_enabled)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        meta = self._camera_meta
        if meta is None:
            return {}
        return {
            "camera": self.camera_name,
            "detect_enabled": meta.detect_enabled,
            "snapshots_enabled": meta.snapshots_enabled,
            "zones": list(meta.zones),
        }

    async def stream_source(self) -> str | None:
        """Never expose upstream RTSP credentials or signed tokens via stream_source."""
        return None

    async def async_camera_image(
        self, width: int | None = None, height: int | None = None
    ) -> bytes | None:
        """Fetch latest camera snapshot JPEG from Frigate (graceful None when offline)."""
        if not self.available:
            return None
        try:
            body, _ct = await self.runtime.client.async_fetch_media(
                f"/api/{self.camera_name}/latest.jpg",
                params={"bbox": 0},
            )
            return cast(bytes, body)
        except FrigateApiError as err:
            _LOGGER.debug(
                "Snapshot unavailable for camera %s: %s", self.camera_name, err
            )
            return None

    async def async_handle_async_webrtc_offer(
        self,
        offer_sdp: str,
        session_id: str,
        send_message: WebRTCSendMessage,
    ) -> None:
        """Forward browser WebRTC SDP offer to Frigate go2rtc."""
        try:
            answer_bytes, _ct, _status = (
                await self.runtime.client.async_go2rtc_webrtc_offer(
                    self.camera_name,
                    offer_sdp.encode("utf-8"),
                    content_type="application/sdp",
                )
            )
            send_message(
                WebRTCAnswer(answer=answer_bytes.decode("utf-8", errors="replace"))
            )
        except FrigateApiError as err:
            send_message(WebRTCError(code="webrtc_failed", message=str(err)))


class FrigateBirdseyeCamera(FrigateBirdseyeEntity, Camera):
    """Frigate Birdseye virtual camera (guards against 404 spam when restream=False)."""

    _attr_name = None

    def __init__(
        self,
        coordinator: Any,
        entry_id: str,
        runtime: Any,
    ) -> None:
        FrigateBirdseyeEntity.__init__(
            self,
            coordinator,
            entry_id,
            runtime,
            listen_keys=frozenset({"birdseye", "birdseye_mode"}),
        )
        Camera.__init__(self)
        self._attr_unique_id = build_unique_id(entry_id, "birdseye", "camera")

    @property
    def _restream_active(self) -> bool:
        data = self.coordinator.data
        if data is None:
            return False
        return bool(
            data.config.birdseye.enabled
            and data.config.birdseye.restream
            and "birdseye" in data.allowed_go2rtc_streams
        )

    @property
    def supported_features(self) -> CameraEntityFeature:
        return (
            CameraEntityFeature.STREAM
            if self._restream_active
            else CameraEntityFeature(0)
        )

    @property
    def available(self) -> bool:
        return bool(super().available and self._restream_active)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.coordinator.data
        if data is None:
            return {}
        return {
            "restream_enabled": data.config.birdseye.restream,
            "mode": data.config.birdseye.mode,
        }

    async def stream_source(self) -> str | None:
        return None

    async def async_camera_image(
        self, width: int | None = None, height: int | None = None
    ) -> bytes | None:
        if not self._restream_active:
            return None
        try:
            body, _ct = await self.runtime.client.async_fetch_media(
                "/api/birdseye/latest.jpg"
            )
            return cast(bytes, body)
        except FrigateApiError as err:
            _LOGGER.debug("Birdseye snapshot unavailable: %s", err)
            return None

    async def async_handle_async_webrtc_offer(
        self,
        offer_sdp: str,
        session_id: str,
        send_message: WebRTCSendMessage,
    ) -> None:
        if not self._restream_active:
            send_message(
                WebRTCError(
                    code="restream_disabled",
                    message="Birdseye restream is disabled in Frigate.",
                )
            )
            return
        try:
            answer_bytes, _ct, _status = (
                await self.runtime.client.async_go2rtc_webrtc_offer(
                    "birdseye",
                    offer_sdp.encode("utf-8"),
                    content_type="application/sdp",
                )
            )
            send_message(
                WebRTCAnswer(answer=answer_bytes.decode("utf-8", errors="replace"))
            )
        except FrigateApiError as err:
            send_message(WebRTCError(code="webrtc_failed", message=str(err)))
