"""Sidebar panel and static frontend registration for Frigate Station."""

from __future__ import annotations

import hashlib
import inspect
from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant

from .const import (
    FRONTEND_URL_BASE,
    PANEL_ICON,
    PANEL_TITLE,
    PANEL_URL_PATH,
    PANEL_WEBCOMPONENT,
)

FRONTEND_DIST_DIR: Path = Path(__file__).resolve().parent / "frontend" / "dist"
PANEL_BUNDLE_FILENAME = "frigate-station-panel.js"
_EXTRA_JS_URL_DATA_KEY = f"{PANEL_URL_PATH}_extra_js_url"


def _panel_module_url() -> str:
    """Return the panel JS module URL with a content-hash query parameter for cache busting."""
    base_url = f"{FRONTEND_URL_BASE}/{PANEL_BUNDLE_FILENAME}"
    bundle_path = FRONTEND_DIST_DIR / PANEL_BUNDLE_FILENAME
    try:
        digest = hashlib.sha256(bundle_path.read_bytes()).hexdigest()[:12]
    except OSError:
        return base_url
    return f"{base_url}?v={digest}"


async def async_register_panel(hass: HomeAssistant) -> None:
    """Register static frontend assets, global extra JS for Lovelace cards, and sidebar panel."""
    static_dir = str(FRONTEND_DIST_DIR)
    if hasattr(hass.http, "async_register_static_paths"):
        try:
            from homeassistant.components.http import StaticPathConfig

            res = hass.http.async_register_static_paths(
                [StaticPathConfig(FRONTEND_URL_BASE, static_dir, cache_headers=False)]
            )
            if inspect.isawaitable(res):
                await res
        except ImportError:
            pass
    elif hasattr(hass.http, "register_static_path"):
        hass.http.register_static_path(
            FRONTEND_URL_BASE, static_dir, cache_headers=False
        )

    if hasattr(hass, "async_add_executor_job"):
        module_url = await hass.async_add_executor_job(_panel_module_url)
    else:
        module_url = _panel_module_url()

    # Load the frontend bundle globally via add_extra_js_url so Lovelace dashboard
    # cards are registered on cold start without opening the sidebar panel first.
    try:
        from homeassistant.components import frontend
    except ImportError:
        frontend = None

    if frontend is not None:
        add_extra_js_url: Any = getattr(frontend, "add_extra_js_url", None)
        if callable(add_extra_js_url):
            prev_url: Any = hass.data.get(_EXTRA_JS_URL_DATA_KEY)
            remove_extra_js_url: Any = getattr(frontend, "remove_extra_js_url", None)
            if (
                isinstance(prev_url, str)
                and prev_url != module_url
                and callable(remove_extra_js_url)
            ):
                remove_extra_js_url(hass, prev_url)
            add_extra_js_url(hass, module_url)
            hass.data[_EXTRA_JS_URL_DATA_KEY] = module_url

    try:
        from homeassistant.components import panel_custom
    except ImportError:
        return

    res = panel_custom.async_register_panel(
        hass,
        webcomponent_name=PANEL_WEBCOMPONENT,
        frontend_url_path=PANEL_URL_PATH,
        module_url=module_url,
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        embed_iframe=False,
        require_admin=False,
    )
    if inspect.isawaitable(res):
        await res


async def async_unregister_panel(hass: HomeAssistant) -> None:
    """Remove the Monitor Center sidebar panel and global extra JS URL if registered."""
    try:
        from homeassistant.components import frontend
    except ImportError:
        return

    remove_fn: Any = getattr(frontend, "async_remove_panel", None)
    if callable(remove_fn):
        result = remove_fn(hass, PANEL_URL_PATH)
        if inspect.isawaitable(result):
            await result

    registered_url: Any = hass.data.pop(_EXTRA_JS_URL_DATA_KEY, None)
    remove_extra_js_url: Any = getattr(frontend, "remove_extra_js_url", None)
    if isinstance(registered_url, str) and callable(remove_extra_js_url):
        remove_extra_js_url(hass, registered_url)
