"""Regression guard against secret-like literals in repository source and tests."""

from __future__ import annotations

import pathlib
import re

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent

SCAN_DIRS = ("custom_components", "tests", ".gitea", "docs")
SCAN_ROOT_FILES = ("README.md",)
SKIP_PARTS = {"node_modules", "dist", ".venv", "venv", "__pycache__", ".pytest_cache"}
SKIP_FILES = {"package-lock.json"}

SECRET_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("PEM private key", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("GitHub token", re.compile(r"(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})")),
    ("AWS access key", re.compile(r"AKIA[0-9A-Z]{16}")),
    ("Basic auth URI", re.compile(r"https?://[^/\s:@\"']+:[^/\s:@\"']+@[A-Za-z0-9.-]+")),
    ("Hex 32+ literal", re.compile(r"[\"'][0-9a-fA-F]{32,}[\"']")),
)

PRIVACY_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("Private IPv4 (192.168.x.x)", re.compile(r"\b192\.168\.\d{1,3}\.\d{1,3}\b")),
    ("Private IPv4 (10.x.x.x)", re.compile(r"\b10\.\d{1,3}\.\d{1,3}\.\d{1,3}\b")),
    ("Private IPv4 (172.16-31.x.x)", re.compile(r"\b172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}\b")),
    ("Internal domain (kapeplus.de)", re.compile(r"kapeplus\.de", re.IGNORECASE)),
    ("Internal host/container label (LXC-209)", re.compile(r"\bLXC[- ]?209\b", re.IGNORECASE)),
    ("Personal camera name (IPCAM*)", re.compile(r"\bIPCAM(?:Vorne|carport|garten|hinten|schuppen)\b", re.IGNORECASE)),
    ("Internal card/task reference", re.compile(r"\b(?:Jarvis-Karte|c-[0-9a-f]{6})\b")),
)


def _iter_source_files() -> list[pathlib.Path]:
    files: list[pathlib.Path] = []
    for rel in SCAN_ROOT_FILES:
        path = REPO_ROOT / rel
        if path.is_file():
            files.append(path)
    for rel in SCAN_DIRS:
        base = REPO_ROOT / rel
        if not base.exists():
            continue
        for path in base.rglob("*"):
            if not path.is_file():
                continue
            if path.name in SKIP_FILES:
                continue
            if any(part in SKIP_PARTS for part in path.parts):
                continue
            files.append(path)
    return sorted(files)


def test_no_secret_literals_in_repo() -> None:
    """Ensure no secret-like literals or internal/private host details exist."""
    findings: list[str] = []
    for path in _iter_source_files():
        text = path.read_text(encoding="utf-8", errors="ignore")
        rel_path = path.relative_to(REPO_ROOT)
        is_gitea_ci = rel_path.parts[0] == ".gitea"
        is_self = rel_path.as_posix() == "tests/test_no_secrets_in_repo.py"
        for lineno, line in enumerate(text.splitlines(), 1):
            for label, pattern in SECRET_PATTERNS:
                if pattern.search(line):
                    findings.append(f"{rel_path}:{lineno}: {label}")
            if not is_gitea_ci and not is_self:
                for label, pattern in PRIVACY_PATTERNS:
                    if label.startswith("Internal domain") and rel_path.as_posix() == "tests/test_frigate_station_hacs.py":
                        continue
                    if pattern.search(line):
                        findings.append(f"{rel_path}:{lineno}: {label}")
    assert not findings, "Secret-like or private literals detected:\n" + "\n".join(findings)
