"""Pytest configuration ensuring Home Assistant stubs are installed cleanly."""

from __future__ import annotations

import sys
from pathlib import Path

_REPO_ROOT = Path(__file__).resolve().parent.parent
if str(_REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(_REPO_ROOT))

from tests.ha_stubs import install_ha_stubs  # noqa: E402

install_ha_stubs()
