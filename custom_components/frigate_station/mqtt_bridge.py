"""Async MQTT event pipeline and WebSocket push dispatcher for Frigate Station."""

from __future__ import annotations

import asyncio
import inspect
import json
import logging
import math
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any, cast

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send

from .api import (
    FrigateValidationError,
    validate_camera,
    validate_identifier,
    validate_mqtt_prefix,
    validate_ptz_preset,
)
from .const import (
    ALLOWED_CAMERA_STATE_FEATURES,
    DEFAULT_MQTT_PREFIX,
    MAX_MQTT_PAYLOAD_BYTES,
    MAX_WS_SUBSCRIPTIONS_GLOBAL,
    MAX_WS_SUBSCRIPTIONS_PER_USER,
    MODE_FULL,
    MODE_UI_BRIDGE,
    MQTT_AUDIO_THROTTLE_SECONDS,
    MQTT_EVENT_UPDATE_COALESCE_SECONDS,
    MQTT_SUBSCRIPTION_CHANNELS,
    NUMERIC_CAMERA_FEATURES,
    PTZ_SERVICE_DIRECTION_TO_MQTT,
    SAFE_ID_RE,
    SIGNAL_FRIGATE_AVAILABILITY,
    SIGNAL_FRIGATE_CAMERA_STATE,
    SIGNAL_FRIGATE_ENTITY_UPDATE,
    SIGNAL_FRIGATE_EVENT,
    SIGNAL_FRIGATE_REVIEW,
    SIGNAL_FRIGATE_STATS,
    SIGNAL_FRIGATE_TRACKED_OBJECT,
    normalize_operation_mode,
)
from .coordinator import FrigateStationCoordinator
from .models import FrigateEvent, RecognitionHit, parse_event, parse_review, parse_stats
from .signing import MediaTokenSigner

_VALID_MQTT_PTZ_COMMANDS = frozenset(PTZ_SERVICE_DIRECTION_TO_MQTT.values())

_LOGGER = logging.getLogger(__name__)

_CHANNEL_TO_SIGNAL: dict[str, str] = {
    "events": SIGNAL_FRIGATE_EVENT,
    "reviews": SIGNAL_FRIGATE_REVIEW,
    "tracked_objects": SIGNAL_FRIGATE_TRACKED_OBJECT,
    "stats": SIGNAL_FRIGATE_STATS,
    "camera_state": SIGNAL_FRIGATE_CAMERA_STATE,
    "availability": SIGNAL_FRIGATE_AVAILABILITY,
}


class SubscriptionQuotaError(FrigateValidationError):
    """Raised when per-user or global WebSocket subscription limits are exceeded."""


@dataclass(frozen=True, slots=True)
class SubscriptionFilter:
    """Filter criteria for a WebSocket real-time event subscription."""

    channels: frozenset[str] = field(
        default_factory=lambda: frozenset({"events", "reviews"})
    )
    cameras: frozenset[str] | None = None
    labels: frozenset[str] | None = None
    zones: frozenset[str] | None = None
    severity: frozenset[str] | None = None

    def matches(self, channel: str, payload: dict[str, Any]) -> bool:
        """Return True if a normalized payload matches this subscription filter."""
        if channel not in self.channels:
            return False

        if self.cameras is not None:
            cam = payload.get("camera")
            if not isinstance(cam, str) or cam not in self.cameras:
                return False

        if self.labels is not None:
            if channel == "events":
                lbl = payload.get("label")
                if not isinstance(lbl, str) or lbl not in self.labels:
                    return False
            elif channel == "reviews":
                objs = payload.get("objects") or ()
                if not any(isinstance(o, str) and o in self.labels for o in objs):
                    return False

        if self.zones is not None and channel in {"events", "reviews"}:
            item_zones = payload.get("zones") or ()
            if not any(isinstance(z, str) and z in self.zones for z in item_zones):
                return False

        if self.severity is not None and channel == "reviews":
            sev = payload.get("severity")
            if not isinstance(sev, str) or sev not in self.severity:
                return False

        return True


@dataclass(slots=True)
class WsSubscription:
    """Active WebSocket subscription bound to a specific HA user."""

    sub_id: int
    user_id: str
    connection: websocket_api.ActiveConnection
    filters: SubscriptionFilter
    created_at: float
    dropped_count: int = 0


class FrigateEventDispatcher:
    """Thread-safe/event-loop dispatcher for WS push subscriptions and HA signals."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry_id: str,
        signer: MediaTokenSigner,
        *,
        operation_mode: str,
        media_token_ttl: int,
    ) -> None:
        self._hass = hass
        self._entry_id = entry_id
        self._signer = signer
        self._operation_mode = normalize_operation_mode(operation_mode)
        self._media_token_ttl = media_token_ttl
        self._subscriptions: dict[tuple[int, int], WsSubscription] = {}
        self._user_counts: dict[str, int] = {}

    @property
    def subscription_count(self) -> int:
        """Return the number of currently active WebSocket subscriptions."""
        return len(self._subscriptions)

    def add_subscription(
        self,
        connection: websocket_api.ActiveConnection,
        msg_id: int,
        user_id: str,
        filters: SubscriptionFilter,
    ) -> Callable[[], None]:
        """Register a WebSocket subscription with per-user and global quota checks."""
        if len(self._subscriptions) >= MAX_WS_SUBSCRIPTIONS_GLOBAL:
            raise SubscriptionQuotaError("Global WebSocket subscription limit reached.")
        if self._user_counts.get(user_id, 0) >= MAX_WS_SUBSCRIPTIONS_PER_USER:
            raise SubscriptionQuotaError(
                f"Per-user WebSocket subscription limit ({MAX_WS_SUBSCRIPTIONS_PER_USER}) reached."
            )

        key = (id(connection), msg_id)
        if key in self._subscriptions:
            raise SubscriptionQuotaError(f"Duplicate subscription id {msg_id}.")

        sub = WsSubscription(
            sub_id=msg_id,
            user_id=user_id,
            connection=connection,
            filters=filters,
            created_at=time.monotonic(),
        )
        self._subscriptions[key] = sub
        self._user_counts[user_id] = self._user_counts.get(user_id, 0) + 1

        @callback
        def _unsubscribe() -> None:
            removed = self._subscriptions.pop(key, None)
            if removed is not None:
                remaining = self._user_counts.get(removed.user_id, 1) - 1
                if remaining <= 0:
                    self._user_counts.pop(removed.user_id, None)
                else:
                    self._user_counts[removed.user_id] = remaining

        subs_map = getattr(connection, "subscriptions", None)
        if isinstance(subs_map, dict):
            subs_map[msg_id] = _unsubscribe

        return cast(Callable[[], None], _unsubscribe)

    @callback
    def dispatch(
        self,
        channel: str,
        normalized_payload: dict[str, Any],
        *,
        event_type: str = "update",
        event_obj: FrigateEvent | None = None,
    ) -> None:
        """Fan out a normalized event to matching WS subscribers and optional HA signals."""
        if channel not in MQTT_SUBSCRIPTION_CHANNELS:
            return

        clean_event_id: str | None = None
        if channel == "events" and event_obj is not None:
            try:
                clean_event_id = validate_identifier(event_obj.event_id, "event_id")
            except FrigateValidationError:
                _LOGGER.warning(
                    "Skipping event dispatch with invalid event_id=%r",
                    event_obj.event_id,
                )
                return

        now = time.time()
        for sub in list(self._subscriptions.values()):
            if not sub.filters.matches(channel, normalized_payload):
                continue

            if channel == "events" and event_obj is not None and clean_event_id is not None:
                payload_out = dict(normalized_payload)
                payload_out["thumbnail_url"] = self._signer.build_signed_url(
                    f"/api/frigate_station/media/event/{clean_event_id}/thumbnail.webp",
                    sub.user_id,
                    ttl_seconds=self._media_token_ttl,
                )
                if event_obj.has_snapshot:
                    payload_out["snapshot_url"] = self._signer.build_signed_url(
                        f"/api/frigate_station/media/event/{clean_event_id}/snapshot.jpg",
                        sub.user_id,
                        ttl_seconds=self._media_token_ttl,
                    )
                if event_obj.has_clip:
                    payload_out["clip_url"] = self._signer.build_signed_url(
                        f"/api/frigate_station/media/event/{clean_event_id}/clip.mp4",
                        sub.user_id,
                        ttl_seconds=self._media_token_ttl,
                    )
            else:
                payload_out = normalized_payload

            envelope = {
                "channel": channel,
                "type": event_type,
                "timestamp": now,
                "payload": payload_out,
            }
            try:
                sub.connection.send_message(
                    websocket_api.event_message(sub.sub_id, envelope)
                )
            except Exception as err:  # noqa: BLE001
                sub.dropped_count += 1
                _LOGGER.debug(
                    "Failed to push WS event to user %s (sub %s): %s",
                    sub.user_id,
                    sub.sub_id,
                    err,
                )

        if self._operation_mode == MODE_FULL:
            signal_name = _CHANNEL_TO_SIGNAL.get(channel)
            if signal_name is not None:
                try:
                    async_dispatcher_send(
                        self._hass, signal_name, self._entry_id, normalized_payload
                    )
                except Exception as err:  # noqa: BLE001
                    _LOGGER.debug("HA dispatcher send failed for %s: %s", signal_name, err)

    @callback
    def dispatch_entity_update(self, scope: str, camera: str, key: str) -> None:
        """Notify subscribed entities in full mode of a granular live-state update."""
        if self._operation_mode != MODE_FULL:
            return
        try:
            async_dispatcher_send(
                self._hass,
                SIGNAL_FRIGATE_ENTITY_UPDATE,
                self._entry_id,
                scope,
                camera,
                key,
            )
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug(
                "Entity dispatcher send failed (%s/%s/%s): %s",
                scope,
                camera,
                key,
                err,
            )

    @callback
    def clear(self) -> None:
        """Remove all tracked subscriptions on bridge shutdown."""
        self._subscriptions.clear()
        self._user_counts.clear()


class FrigateMqttBridge:
    """Async MQTT subscriber bridging Frigate topics to WS & Coordinator."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry_id: str,
        topic_prefix: str,
        coordinator: FrigateStationCoordinator,
        dispatcher: FrigateEventDispatcher,
        *,
        operation_mode: str = MODE_UI_BRIDGE,
        coalesce_seconds: float = MQTT_EVENT_UPDATE_COALESCE_SECONDS,
        audio_throttle_seconds: float = MQTT_AUDIO_THROTTLE_SECONDS,
    ) -> None:
        self._hass = hass
        self._entry_id = entry_id
        self._operation_mode = normalize_operation_mode(operation_mode)
        try:
            self._prefix = validate_mqtt_prefix(topic_prefix)
        except FrigateValidationError:
            _LOGGER.warning(
                "Invalid MQTT prefix %r; falling back to %r",
                topic_prefix,
                DEFAULT_MQTT_PREFIX,
            )
            self._prefix = DEFAULT_MQTT_PREFIX
        self._coordinator = coordinator
        self._dispatcher = dispatcher
        self._coalesce_seconds = max(0.0, float(coalesce_seconds))
        self._audio_throttle_seconds = max(0.0, float(audio_throttle_seconds))

        self._unsubscribes: list[Callable[[], None]] = []
        self._mqtt_available = False
        self._frigate_online: bool | None = None
        self._pending_event_updates: dict[str, tuple[asyncio.TimerHandle, FrigateEvent]] = {}
        self._last_audio_sent: dict[tuple[str, str], float] = {}
        self._last_motion_state: dict[str, str] = {}
        self._last_camera_state: dict[tuple[str, str], bool | str | int] = {}

        # Lightweight counters for diagnostics & tests
        self.received_count: int = 0
        self.rejected_oversized: int = 0
        self.rejected_malformed: int = 0

    @property
    def is_connected(self) -> bool:
        """Return True if MQTT subscriptions are active."""
        return self._mqtt_available and len(self._unsubscribes) > 0

    @property
    def frigate_online(self) -> bool | None:
        """Return last known availability state from {prefix}/available."""
        return self._frigate_online

    @property
    def topic_prefix(self) -> str:
        """Return validated MQTT topic prefix."""
        return self._prefix

    @property
    def operation_mode(self) -> str:
        """Return normalized operation mode ('ui_bridge' or 'full')."""
        return self._operation_mode

    @property
    def subscription_topics(self) -> tuple[str, ...]:
        """Return non-overlapping MQTT topics subscribed for the active mode."""
        return self._build_subscription_topics()

    def _build_subscription_topics(self) -> tuple[str, ...]:
        """Build mode-specific topic list avoiding broker wildcard overlaps."""
        common_topics = (
            f"{self._prefix}/events",
            f"{self._prefix}/reviews",
            f"{self._prefix}/tracked_object_update",
            f"{self._prefix}/stats",
            f"{self._prefix}/available",
            f"{self._prefix}/+/+/state",
            f"{self._prefix}/+/+/active",
        )
        if self._operation_mode == MODE_FULL:
            return (
                *common_topics,
                f"{self._prefix}/+/audio/+",
                f"{self._prefix}/+/classification/+",
                f"{self._prefix}/+/+",
            )
        return (
            *common_topics,
            f"{self._prefix}/+/motion",
            f"{self._prefix}/+/audio/dBFS",
            f"{self._prefix}/+/audio/rms",
        )

    async def async_start(self) -> bool:
        """Subscribe to targeted Frigate MQTT topics with graceful degradation."""
        if self._unsubscribes:
            return True

        components: set[str] = set(getattr(self._hass.config, "components", set()) or ())
        if "mqtt" not in components:
            _LOGGER.warning(
                "Home Assistant MQTT integration not loaded; Frigate Station will run without live MQTT push"
            )
            self._mqtt_available = False
            return False

        try:
            from homeassistant.components import mqtt
        except ImportError:
            _LOGGER.warning("homeassistant.components.mqtt unavailable; skipping MQTT bridge")
            self._mqtt_available = False
            return False

        topics = self._build_subscription_topics()

        try:
            for topic in topics:
                unsub = await mqtt.async_subscribe(
                    self._hass,
                    topic,
                    self._on_message,
                    encoding="utf-8",
                )
                self._unsubscribes.append(unsub)
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning("Failed to subscribe to Frigate MQTT topics: %s", err)
            await self.async_stop()
            self._mqtt_available = False
            return False

        self._mqtt_available = True
        return True

    async def async_stop(self) -> None:
        """Unsubscribe from all MQTT topics and cancel pending timers."""
        for handle, _ in self._pending_event_updates.values():
            handle.cancel()
        self._pending_event_updates.clear()

        for unsub in self._unsubscribes:
            try:
                unsub()
            except Exception as err:  # noqa: BLE001
                _LOGGER.debug("Error unsubscribing MQTT callback: %s", err)
        self._unsubscribes.clear()
        self._last_audio_sent.clear()
        self._last_motion_state.clear()
        self._last_camera_state.clear()
        self._mqtt_available = False
        self._dispatcher.clear()

    async def async_publish_ptz(self, camera: str, command: str) -> bool:
        """Publish an explicit PTZ control command to {prefix}/{camera}/ptz."""
        allowed = self._allowed_cameras() or None
        clean_cam = validate_camera(camera, allowed_cameras=allowed)
        if not isinstance(command, str):
            raise FrigateValidationError("PTZ command must be a string.")
        clean_cmd = command.strip()
        if clean_cmd in _VALID_MQTT_PTZ_COMMANDS:
            pass
        elif clean_cmd.startswith("preset_"):
            preset_name = clean_cmd.removeprefix("preset_")
            clean_cmd = f"preset_{validate_ptz_preset(preset_name)}"
        else:
            raise FrigateValidationError(f"Unsupported MQTT PTZ command: {command!r}")

        if not self.is_connected:
            return False

        try:
            from homeassistant.components import mqtt
        except ImportError:
            return False

        topic = f"{self._prefix}/{clean_cam}/ptz"
        result = mqtt.async_publish(self._hass, topic, clean_cmd)
        if inspect.isawaitable(result):
            await result
        return True

    @callback
    def _on_message(self, msg: Any) -> None:
        """Handle incoming MQTT message on the HA event loop (non-blocking)."""
        topic = getattr(msg, "topic", "")
        raw_payload = getattr(msg, "payload", "")
        if not isinstance(topic, str) or not topic.startswith(f"{self._prefix}/"):
            return

        if isinstance(raw_payload, (bytes, bytearray)):
            if len(raw_payload) > MAX_MQTT_PAYLOAD_BYTES:
                self.rejected_oversized += 1
                return
            try:
                payload_text = bytes(raw_payload).decode("utf-8")
            except UnicodeDecodeError:
                self.rejected_malformed += 1
                return
        elif isinstance(raw_payload, str):
            if len(raw_payload.encode("utf-8")) > MAX_MQTT_PAYLOAD_BYTES:
                self.rejected_oversized += 1
                return
            payload_text = raw_payload
        else:
            self.rejected_malformed += 1
            return

        self.received_count += 1
        subtopic = topic.removeprefix(f"{self._prefix}/")

        if subtopic == "events":
            self._handle_events(payload_text)
        elif subtopic == "reviews":
            self._handle_reviews(payload_text)
        elif subtopic == "tracked_object_update":
            self._handle_tracked_object_update(payload_text)
        elif subtopic == "stats":
            self._handle_stats(payload_text)
        elif subtopic == "available":
            self._handle_available(payload_text)
        else:
            self._handle_camera_topic(subtopic, payload_text)

    def _parse_json_dict(self, payload_text: str) -> dict[str, Any] | None:
        try:
            parsed = json.loads(payload_text)
        except (ValueError, TypeError):
            self.rejected_malformed += 1
            return None
        if not isinstance(parsed, dict):
            self.rejected_malformed += 1
            return None
        return parsed

    def _allowed_cameras(self) -> frozenset[str]:
        if self._coordinator.data is None:
            return frozenset()
        return cast(frozenset[str], self._coordinator.data.allowed_cameras)

    def _allowed_zones(self) -> frozenset[str]:
        if self._coordinator.data is None:
            return frozenset()
        return cast(frozenset[str], self._coordinator.data.allowed_zones)

    @callback
    def _dispatch_event_live_updates(
        self, event: FrigateEvent, msg_type: str
    ) -> None:
        if event.camera and event.label and msg_type != "delete":
            self._dispatcher.dispatch_entity_update(
                "camera", event.camera, f"image:{event.label}"
            )
            if event.sub_label:
                if event.label == "person":
                    self._dispatcher.dispatch_entity_update(
                        "camera", event.camera, "face"
                    )
                elif event.label == "car":
                    self._dispatcher.dispatch_entity_update(
                        "camera", event.camera, "lpr"
                    )

    @callback
    def _handle_events(self, payload_text: str) -> None:
        data = self._parse_json_dict(payload_text)
        if data is None:
            return
        msg_type = str(data.get("type") or "update").lower()
        raw_event: dict[str, Any] = after if isinstance(after := data.get("after"), dict) else data
        event = parse_event(raw_event)
        if not event.event_id:
            return

        if msg_type == "update" and self._coalesce_seconds > 0:
            existing = self._pending_event_updates.pop(event.event_id, None)
            if existing is not None:
                existing[0].cancel()
            loop = asyncio.get_running_loop()
            handle = loop.call_later(
                self._coalesce_seconds,
                self._flush_coalesced_event,
                event.event_id,
            )
            self._pending_event_updates[event.event_id] = (handle, event)
            return

        pending = self._pending_event_updates.pop(event.event_id, None)
        if pending is not None:
            pending[0].cancel()

        self._coordinator.async_apply_mqtt_event(event, event_type=msg_type)
        self._dispatcher.dispatch(
            "events",
            event.to_dict(),
            event_type=msg_type,
            event_obj=event,
        )
        self._dispatch_event_live_updates(event, msg_type)

    @callback
    def _flush_coalesced_event(self, event_id: str) -> None:
        entry = self._pending_event_updates.pop(event_id, None)
        if entry is None:
            return
        _, event = entry
        self._coordinator.async_apply_mqtt_event(event, event_type="update")
        self._dispatcher.dispatch(
            "events",
            event.to_dict(),
            event_type="update",
            event_obj=event,
        )
        self._dispatch_event_live_updates(event, "update")

    @callback
    def _handle_reviews(self, payload_text: str) -> None:
        data = self._parse_json_dict(payload_text)
        if data is None:
            return
        msg_type = str(data.get("type") or "update").lower()
        raw_review: dict[str, Any] = after if isinstance(after := data.get("after"), dict) else data
        review = parse_review(raw_review)
        if not review.review_id:
            return
        self._coordinator.async_apply_mqtt_review(review, review_type=msg_type)
        self._dispatcher.dispatch(
            "reviews",
            review.to_dict(),
            event_type=msg_type,
        )

    @callback
    def _handle_tracked_object_update(self, payload_text: str) -> None:
        data = self._parse_json_dict(payload_text)
        if data is None:
            return
        update_type = str(data.get("type") or "unknown")
        obj_id = str(data.get("id") or "")
        camera = str(data.get("camera") or "")
        if not obj_id:
            return
        normalized = {
            "id": obj_id,
            "camera": camera,
            "type": update_type,
            "text": data.get("text"),
            "name": data.get("name"),
            "score": data.get("score"),
            "timestamp": data.get("timestamp"),
        }
        self._dispatcher.dispatch(
            "tracked_objects",
            normalized,
            event_type=update_type,
        )

        if camera and camera in self._allowed_cameras():
            try:
                score = float(data.get("score") or 0.0)
            except (TypeError, ValueError):
                score = 0.0
            try:
                ts = float(data.get("timestamp") or time.time())
            except (TypeError, ValueError):
                ts = time.time()

            if update_type == "face":
                val = str(data.get("name") or data.get("text") or "").strip()
                if val:
                    self._coordinator.async_apply_live_recognition(
                        camera,
                        "face",
                        RecognitionHit(
                            value=val,
                            score=score,
                            timestamp=ts,
                            event_id=obj_id,
                            camera=camera,
                        ),
                    )
                    self._dispatcher.dispatch_entity_update("camera", camera, "face")
            elif update_type == "lpr":
                val = str(data.get("text") or data.get("name") or "").strip()
                if val:
                    self._coordinator.async_apply_live_recognition(
                        camera,
                        "lpr",
                        RecognitionHit(
                            value=val,
                            score=score,
                            timestamp=ts,
                            event_id=obj_id,
                            camera=camera,
                        ),
                    )
                    self._dispatcher.dispatch_entity_update("camera", camera, "lpr")
            elif update_type == "classification":
                model = str(data.get("model") or "").strip()
                val = str(
                    data.get("sub_label")
                    or data.get("text")
                    or data.get("name")
                    or data.get("label")
                    or ""
                ).strip()
                if model and val and SAFE_ID_RE.fullmatch(model):
                    self._coordinator.async_apply_live_recognition(
                        camera,
                        "classification",
                        RecognitionHit(
                            value=val,
                            score=score,
                            timestamp=ts,
                            event_id=obj_id,
                            camera=camera,
                        ),
                        model=model,
                    )
                    self._dispatcher.dispatch_entity_update(
                        "camera", camera, f"classification:{model}"
                    )

    @callback
    def _handle_stats(self, payload_text: str) -> None:
        data = self._parse_json_dict(payload_text)
        if data is None:
            return
        stats = parse_stats(data)
        self._coordinator.async_apply_mqtt_stats(stats)
        self._dispatcher.dispatch(
            "stats",
            stats.to_dict(),
            event_type="update",
        )

    @callback
    def _handle_available(self, payload_text: str) -> None:
        status = payload_text.strip().lower()
        online = status == "online"
        self._frigate_online = online
        self._coordinator.async_set_availability(online)
        self._dispatcher.dispatch(
            "availability",
            {"online": online, "status": status or "offline"},
            event_type="state",
        )
        self._dispatcher.dispatch_entity_update("server", "*", "availability")

    @callback
    def _handle_camera_topic(self, subtopic: str, payload_text: str) -> None:
        parts = subtopic.split("/")
        if len(parts) < 2:
            return
        entity = parts[0]
        allowed_cams = self._allowed_cameras()
        allowed_zones = self._allowed_zones()
        is_cam = entity in allowed_cams
        is_zone = entity in allowed_zones
        if not is_cam and not is_zone and entity != "*":
            return

        if len(parts) == 3 and parts[2] == "state" and (is_cam or entity == "*"):
            feature = parts[1]
            if feature not in ALLOWED_CAMERA_STATE_FEATURES:
                return
            if feature in NUMERIC_CAMERA_FEATURES:
                try:
                    num_val = int(float(payload_text.strip()))
                except (ValueError, OverflowError):
                    return
                min_v, max_v = NUMERIC_CAMERA_FEATURES[feature]
                if num_val < min_v or num_val > max_v:
                    return
                val: bool | str | int = num_val
            else:
                raw_val = payload_text.strip().upper()
                if feature == "birdseye_mode":
                    val = raw_val
                elif raw_val in {"ON", "OFF"}:
                    val = raw_val == "ON"
                else:
                    return
            state_key = (entity, feature)
            if self._last_camera_state.get(state_key) == val:
                return
            self._last_camera_state[state_key] = val
            self._coordinator.async_apply_mqtt_camera_state(entity, feature, val)
            self._dispatcher.dispatch(
                "camera_state",
                {"camera": entity, "feature": feature, "value": val},
                event_type="state",
            )
            self._dispatcher.dispatch_entity_update(
                "birdseye" if entity == "*" else "camera", entity, feature
            )
            return

        if len(parts) == 2 and parts[1] == "motion" and is_cam:
            state = payload_text.strip().upper()
            if state not in {"ON", "OFF"}:
                return
            if self._last_motion_state.get(entity) == state:
                return
            self._last_motion_state[entity] = state
            self._coordinator.async_apply_live_motion(entity, state == "ON")
            self._dispatcher.dispatch(
                "camera_state",
                {"camera": entity, "feature": "motion_active", "value": state == "ON"},
                event_type="motion",
            )
            self._dispatcher.dispatch_entity_update("camera", entity, "motion")
            return

        if len(parts) == 3 and parts[1] == "audio" and is_cam:
            metric = parts[2]
            if metric in {"dBFS", "rms"}:
                now = time.monotonic()
                key = (entity, metric)
                if (now - self._last_audio_sent.get(key, 0.0)) < self._audio_throttle_seconds:
                    return
                try:
                    numeric_val = float(payload_text.strip())
                except ValueError:
                    return
                if not math.isfinite(numeric_val):
                    return
                self._last_audio_sent[key] = now
                self._coordinator.async_apply_live_audio_level(
                    entity, metric, numeric_val
                )
                self._dispatcher.dispatch(
                    "camera_state",
                    {"camera": entity, "feature": f"audio_{metric}", "value": numeric_val},
                    event_type="telemetry",
                )
                self._dispatcher.dispatch_entity_update(
                    "camera", entity, f"audio_{metric.lower()}"
                )
                return

            if SAFE_ID_RE.fullmatch(metric):
                raw_state = payload_text.strip().upper()
                if raw_state not in {"ON", "OFF"}:
                    return
                self._coordinator.async_apply_live_audio_detection(
                    entity, metric, raw_state == "ON"
                )
                self._dispatcher.dispatch_entity_update(
                    "camera", entity, f"audio:{metric}"
                )
            return

        if len(parts) == 3 and parts[1] == "classification" and is_cam:
            model = parts[2]
            if not SAFE_ID_RE.fullmatch(model):
                return
            stripped = payload_text.strip()
            if not stripped:
                return
            cls_val = ""
            cls_score = 0.0
            if stripped.startswith("{"):
                parsed = self._parse_json_dict(stripped)
                if parsed is None:
                    return
                cls_val = str(
                    parsed.get("state")
                    or parsed.get("label")
                    or parsed.get("value")
                    or parsed.get("sub_label")
                    or ""
                ).strip()
                try:
                    cls_score = float(parsed.get("score") or 0.0)
                except (TypeError, ValueError):
                    cls_score = 0.0
            else:
                cls_val = stripped[:128]
            if not cls_val:
                return
            self._coordinator.async_apply_live_recognition(
                entity,
                "classification",
                RecognitionHit(
                    value=cls_val,
                    score=cls_score,
                    timestamp=time.time(),
                    camera=entity,
                ),
                model=model,
            )
            self._dispatcher.dispatch_entity_update(
                "camera", entity, f"classification:{model}"
            )
            return

        if len(parts) == 3 and parts[2] == "active":
            object_label = parts[1]
            if not SAFE_ID_RE.fullmatch(object_label):
                return
            try:
                count = int(payload_text.strip())
            except ValueError:
                return
            if is_cam:
                self._coordinator.async_apply_live_object_count(
                    entity, object_label, count, active=True
                )
                self._dispatcher.dispatch(
                    "camera_state",
                    {
                        "camera": entity,
                        "feature": "active_count",
                        "object_label": object_label,
                        "count": count,
                    },
                    event_type="active",
                )
                self._dispatcher.dispatch_entity_update(
                    "camera", entity, f"count:{object_label}"
                )
            if is_zone:
                affected = self._coordinator.async_apply_live_zone_count(
                    entity, object_label, count, active=True
                )
                for cam_name in affected:
                    self._dispatcher.dispatch_entity_update(
                        "camera", cam_name, f"zone:{entity}:{object_label}"
                    )
            return

        if len(parts) == 2 and parts[1] != "motion":
            object_label = parts[1]
            if not SAFE_ID_RE.fullmatch(object_label):
                return
            try:
                count = int(payload_text.strip())
            except ValueError:
                return
            if is_cam:
                self._coordinator.async_apply_live_object_count(
                    entity, object_label, count, active=False
                )
                self._dispatcher.dispatch_entity_update(
                    "camera", entity, f"count:{object_label}"
                )
            if is_zone:
                affected = self._coordinator.async_apply_live_zone_count(
                    entity, object_label, count, active=False
                )
                for cam_name in affected:
                    self._dispatcher.dispatch_entity_update(
                        "camera", cam_name, f"zone:{entity}:{object_label}"
                    )
