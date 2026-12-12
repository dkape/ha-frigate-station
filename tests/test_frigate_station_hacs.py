"""Validation tests for HACS compliance, CI/CD shared pipelines, GitHub mirror sync, and Renovate."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GITHUB_MIRROR_URL = "https://github.com/dkape/ha-frigate-station"


def test_hacs_json_is_valid() -> None:
    """hacs.json contains required HACS metadata."""
    hacs_path = ROOT / "hacs.json"
    assert hacs_path.is_file()
    data = json.loads(hacs_path.read_text(encoding="utf-8"))
    assert data["name"] == "Frigate Station"
    assert data["render_readme"] is True
    assert re.match(r"^\d+\.\d+\.\d+$", data["homeassistant"])


def test_manifest_uses_public_github_urls_for_hacs() -> None:
    """manifest.json exposes HACS-conformant GitHub documentation and issue_tracker URLs."""
    manifest_path = ROOT / "custom_components" / "frigate_station" / "manifest.json"
    assert manifest_path.is_file()
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    assert manifest["domain"] == "frigate_station"
    assert manifest["documentation"] == GITHUB_MIRROR_URL
    assert manifest["issue_tracker"] == f"{GITHUB_MIRROR_URL}/issues"
    assert manifest["version"]
    assert manifest["codeowners"]


def test_frontend_bundle_exists_for_hacs() -> None:
    """Pre-built frontend bundle is committed so HACS installs work without Node build."""
    bundle = ROOT / "custom_components" / "frigate_station" / "frontend" / "dist" / "frigate-station-panel.js"
    assert bundle.is_file()
    assert bundle.stat().st_size > 1024


def test_ci_workflow_shared_pipelines_and_github_sync() -> None:
    """ci.yml uses shared pipelines, pinned checkout, auto-fix, and main-only github-sync."""
    ci_path = ROOT / ".gitea" / "workflows" / "ci.yml"
    content = ci_path.read_text(encoding="utf-8")

    for template in (
        "kapeplus.de/shared-pipelines/.gitea/workflows/security-scan.yml@main",
        "kapeplus.de/shared-pipelines/.gitea/workflows/python-test.yml@main",
        "kapeplus.de/shared-pipelines/.gitea/workflows/node-test.yml@main",
        "kapeplus.de/shared-pipelines/.gitea/workflows/auto-fix.yml@main",
    ):
        assert template in content

    assert "github-sync:" in content
    assert "github.ref == 'refs/heads/main'" in content
    assert "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1" in content
    assert f"{GITHUB_MIRROR_URL}.git" in content
    assert "secrets.GITHUBTOKEN" in content
    assert "!startsWith(github.head_ref || github.ref_name, 'renovate/')" in content

    try:
        import yaml  # type: ignore[import-untyped]
    except ImportError:
        return
    parsed = yaml.safe_load(content)
    assert "jobs" in parsed
    assert {"security", "python-tests", "frontend-tests", "github-sync", "auto-fix"} <= set(parsed["jobs"])


def test_renovate_workflow_and_config() -> None:
    """Renovate workflow uses shared template and renovate.json5 is valid JSON."""
    wf_path = ROOT / ".gitea" / "workflows" / "renovate.yml"
    cfg_path = ROOT / ".gitea" / "renovate.json5"
    assert wf_path.is_file()
    assert cfg_path.is_file()

    wf_content = wf_path.read_text(encoding="utf-8")
    assert "kapeplus.de/shared-pipelines/.gitea/workflows/renovate.yml@main" in wf_content
    assert "cron:" in wf_content

    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    assert cfg["dependencyDashboard"] is True
    assert "kapeplus.de/shared-pipelines" in cfg["ignoreDeps"]
    managers = {
        m
        for rule in cfg["packageRules"]
        for m in rule.get("matchManagers", [])
    }
    assert {"github-actions", "npm", "pip_requirements"} <= managers
