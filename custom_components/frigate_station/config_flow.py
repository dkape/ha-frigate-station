"""Config flow and options flow for Frigate Station."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import (
    FrigateApiClient,
    FrigateAuthError,
    FrigateConnectionError,
    FrigateValidationError,
    validate_base_url,
    validate_mqtt_prefix,
)
from .const import (
    CONF_AUTO_CLEANUP_EXPORTS,
    CONF_BASE_URL,
    CONF_EXPORT_RETENTION_DAYS,
    CONF_MEDIA_TOKEN_TTL,
    CONF_MIN_FREE_DISK_PERCENT,
    CONF_MQTT_PREFIX,
    CONF_OPERATION_MODE,
    CONF_TOKEN,
    CONF_VERIFY_SSL,
    DEFAULT_AUTO_CLEANUP_EXPORTS,
    DEFAULT_BASE_URL,
    DEFAULT_EXPORT_RETENTION_DAYS,
    DEFAULT_MEDIA_TOKEN_TTL,
    DEFAULT_MIN_FREE_DISK_PERCENT,
    DEFAULT_MQTT_PREFIX,
    DEFAULT_OPERATION_MODE,
    DEFAULT_VERIFY_SSL,
    DOMAIN,
    MAX_EXPORT_RETENTION_DAYS,
    MAX_MEDIA_TOKEN_TTL,
    MIN_EXPORT_RETENTION_DAYS,
    MIN_FREE_DISK_PERCENT_MAX,
    MIN_FREE_DISK_PERCENT_MIN,
    OPERATION_MODES,
    normalize_operation_mode,
)
from .models import clamp_disk_policy


class FrigateStationConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):  # type: ignore[call-arg]
    """Handle a config flow for Frigate Station."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.FlowResult:
        """Handle the initial configuration step."""
        errors: dict[str, str] = {}

        if user_input is not None:
            try:
                base_url = validate_base_url(user_input[CONF_BASE_URL])
                raw_prefix = str(
                    user_input.get(CONF_MQTT_PREFIX, DEFAULT_MQTT_PREFIX)
                ).strip() or DEFAULT_MQTT_PREFIX
                mqtt_prefix = validate_mqtt_prefix(raw_prefix)
                verify_ssl = bool(user_input.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL))
                token = user_input.get(CONF_TOKEN) or None

                session = async_get_clientsession(self.hass, verify_ssl=verify_ssl)
                client = FrigateApiClient(
                    session,
                    base_url,
                    token=token,
                    verify_ssl=verify_ssl,
                )
                version = await client.async_get_version()

                await self.async_set_unique_id(base_url)
                self._abort_if_unique_id_configured()

                min_free, retention_days = clamp_disk_policy(
                    user_input.get(
                        CONF_MIN_FREE_DISK_PERCENT, DEFAULT_MIN_FREE_DISK_PERCENT
                    ),
                    user_input.get(
                        CONF_EXPORT_RETENTION_DAYS, DEFAULT_EXPORT_RETENTION_DAYS
                    ),
                )
                data = {
                    CONF_BASE_URL: base_url,
                    CONF_TOKEN: token or "",
                    CONF_VERIFY_SSL: verify_ssl,
                    CONF_MQTT_PREFIX: mqtt_prefix,
                    CONF_OPERATION_MODE: normalize_operation_mode(
                        user_input.get(CONF_OPERATION_MODE, DEFAULT_OPERATION_MODE)
                    ),
                    CONF_MEDIA_TOKEN_TTL: max(
                        1,
                        min(
                            int(
                                user_input.get(
                                    CONF_MEDIA_TOKEN_TTL, DEFAULT_MEDIA_TOKEN_TTL
                                )
                            ),
                            MAX_MEDIA_TOKEN_TTL,
                        ),
                    ),
                    CONF_MIN_FREE_DISK_PERCENT: min_free,
                    CONF_EXPORT_RETENTION_DAYS: retention_days,
                    CONF_AUTO_CLEANUP_EXPORTS: bool(
                        user_input.get(
                            CONF_AUTO_CLEANUP_EXPORTS, DEFAULT_AUTO_CLEANUP_EXPORTS
                        )
                    ),
                }
                return self.async_create_entry(
                    title=f"Frigate Station ({version})",
                    data=data,
                )
            except FrigateValidationError:
                errors["base"] = "invalid_url"
            except FrigateAuthError:
                errors["base"] = "invalid_auth"
            except FrigateConnectionError:
                errors["base"] = "cannot_connect"
            except Exception:  # noqa: BLE001
                errors["base"] = "unknown"

        schema = vol.Schema(
            {
                vol.Required(CONF_BASE_URL, default=DEFAULT_BASE_URL): str,
                vol.Optional(CONF_TOKEN, default=""): str,
                vol.Optional(CONF_VERIFY_SSL, default=DEFAULT_VERIFY_SSL): bool,
                vol.Optional(CONF_MQTT_PREFIX, default=DEFAULT_MQTT_PREFIX): str,
                vol.Optional(
                    CONF_OPERATION_MODE, default=DEFAULT_OPERATION_MODE
                ): vol.In(OPERATION_MODES),
                vol.Optional(
                    CONF_MEDIA_TOKEN_TTL, default=DEFAULT_MEDIA_TOKEN_TTL
                ): vol.All(vol.Coerce(int), vol.Range(min=1, max=MAX_MEDIA_TOKEN_TTL)),
                vol.Optional(
                    CONF_MIN_FREE_DISK_PERCENT, default=DEFAULT_MIN_FREE_DISK_PERCENT
                ): vol.All(
                    vol.Coerce(float),
                    vol.Range(
                        min=MIN_FREE_DISK_PERCENT_MIN,
                        max=MIN_FREE_DISK_PERCENT_MAX,
                    ),
                ),
                vol.Optional(
                    CONF_EXPORT_RETENTION_DAYS, default=DEFAULT_EXPORT_RETENTION_DAYS
                ): vol.All(
                    vol.Coerce(int),
                    vol.Range(
                        min=MIN_EXPORT_RETENTION_DAYS,
                        max=MAX_EXPORT_RETENTION_DAYS,
                    ),
                ),
                vol.Optional(
                    CONF_AUTO_CLEANUP_EXPORTS, default=DEFAULT_AUTO_CLEANUP_EXPORTS
                ): bool,
            }
        )
        return self.async_show_form(
            step_id="user",
            data_schema=schema,
            errors=errors,
        )

    @staticmethod
    @callback
    def async_get_options_flow(
        config_entry: config_entries.ConfigEntry,
    ) -> FrigateStationOptionsFlow:
        """Return the options flow handler."""
        return FrigateStationOptionsFlow(config_entry)


class FrigateStationOptionsFlow(config_entries.OptionsFlow):
    """Handle options for Frigate Station."""

    def __init__(self, config_entry: config_entries.ConfigEntry) -> None:
        self._config_entry = config_entry

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.FlowResult:
        """Manage the integration options."""
        if user_input is not None:
            ttl = max(
                1,
                min(
                    int(user_input.get(CONF_MEDIA_TOKEN_TTL, DEFAULT_MEDIA_TOKEN_TTL)),
                    MAX_MEDIA_TOKEN_TTL,
                ),
            )
            min_free, retention_days = clamp_disk_policy(
                user_input.get(
                    CONF_MIN_FREE_DISK_PERCENT, DEFAULT_MIN_FREE_DISK_PERCENT
                ),
                user_input.get(
                    CONF_EXPORT_RETENTION_DAYS, DEFAULT_EXPORT_RETENTION_DAYS
                ),
            )
            return self.async_create_entry(
                title="",
                data={
                    CONF_OPERATION_MODE: normalize_operation_mode(
                        user_input.get(CONF_OPERATION_MODE, DEFAULT_OPERATION_MODE)
                    ),
                    CONF_MEDIA_TOKEN_TTL: ttl,
                    CONF_VERIFY_SSL: bool(
                        user_input.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL)
                    ),
                    CONF_MIN_FREE_DISK_PERCENT: min_free,
                    CONF_EXPORT_RETENTION_DAYS: retention_days,
                    CONF_AUTO_CLEANUP_EXPORTS: bool(
                        user_input.get(
                            CONF_AUTO_CLEANUP_EXPORTS, DEFAULT_AUTO_CLEANUP_EXPORTS
                        )
                    ),
                },
            )

        current_mode = normalize_operation_mode(
            self._config_entry.options.get(
                CONF_OPERATION_MODE,
                self._config_entry.data.get(
                    CONF_OPERATION_MODE, DEFAULT_OPERATION_MODE
                ),
            )
        )
        current_ttl = self._config_entry.options.get(
            CONF_MEDIA_TOKEN_TTL,
            self._config_entry.data.get(CONF_MEDIA_TOKEN_TTL, DEFAULT_MEDIA_TOKEN_TTL),
        )
        current_ssl = self._config_entry.options.get(
            CONF_VERIFY_SSL,
            self._config_entry.data.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL),
        )
        current_min_free, current_retention = clamp_disk_policy(
            self._config_entry.options.get(
                CONF_MIN_FREE_DISK_PERCENT,
                self._config_entry.data.get(
                    CONF_MIN_FREE_DISK_PERCENT, DEFAULT_MIN_FREE_DISK_PERCENT
                ),
            ),
            self._config_entry.options.get(
                CONF_EXPORT_RETENTION_DAYS,
                self._config_entry.data.get(
                    CONF_EXPORT_RETENTION_DAYS, DEFAULT_EXPORT_RETENTION_DAYS
                ),
            ),
        )
        current_auto_cleanup = bool(
            self._config_entry.options.get(
                CONF_AUTO_CLEANUP_EXPORTS,
                self._config_entry.data.get(
                    CONF_AUTO_CLEANUP_EXPORTS, DEFAULT_AUTO_CLEANUP_EXPORTS
                ),
            )
        )

        schema = vol.Schema(
            {
                vol.Optional(CONF_OPERATION_MODE, default=current_mode): vol.In(
                    OPERATION_MODES
                ),
                vol.Optional(CONF_MEDIA_TOKEN_TTL, default=current_ttl): vol.All(
                    vol.Coerce(int), vol.Range(min=1, max=MAX_MEDIA_TOKEN_TTL)
                ),
                vol.Optional(CONF_VERIFY_SSL, default=current_ssl): bool,
                vol.Optional(
                    CONF_MIN_FREE_DISK_PERCENT, default=current_min_free
                ): vol.All(
                    vol.Coerce(float),
                    vol.Range(
                        min=MIN_FREE_DISK_PERCENT_MIN,
                        max=MIN_FREE_DISK_PERCENT_MAX,
                    ),
                ),
                vol.Optional(
                    CONF_EXPORT_RETENTION_DAYS, default=current_retention
                ): vol.All(
                    vol.Coerce(int),
                    vol.Range(
                        min=MIN_EXPORT_RETENTION_DAYS,
                        max=MAX_EXPORT_RETENTION_DAYS,
                    ),
                ),
                vol.Optional(
                    CONF_AUTO_CLEANUP_EXPORTS, default=current_auto_cleanup
                ): bool,
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema)
