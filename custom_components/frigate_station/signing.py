"""HMAC-SHA256 URL signing and verification for media proxy endpoints."""

from __future__ import annotations

import hashlib
import hmac
import secrets
import time
from dataclasses import dataclass
from urllib.parse import urlencode

from .const import (
    CLOCK_SKEW_LEEWAY_SECONDS,
    DEFAULT_MEDIA_TOKEN_TTL,
    MAX_MEDIA_TOKEN_TTL,
)


@dataclass(frozen=True, slots=True)
class SignedClaims:
    """Verified claims extracted from an HMAC-SHA256 media proxy URL."""

    user_id: str
    exp: int
    path: str


class MediaTokenSigner:
    """Signs and verifies short-lived media proxy tokens bound to user_id and path."""

    def __init__(self, key: bytes | None = None) -> None:
        if key is None:
            key = secrets.token_bytes(32)
        if len(key) < 32:
            raise ValueError("Signing key must be at least 32 bytes.")
        self._key = key

    @property
    def key_hex(self) -> str:
        """Return hex-encoded signing key for encrypted HA storage."""
        return self._key.hex()

    @classmethod
    def from_hex(cls, key_hex: str) -> MediaTokenSigner:
        """Restore signer from hex-encoded key."""
        return cls(bytes.fromhex(key_hex))

    def _compute_signature(self, path: str, user_id: str, exp: int) -> str:
        payload = f"{user_id}:{exp}:{path}".encode()
        return hmac.new(self._key, payload, hashlib.sha256).hexdigest()

    def sign_path(
        self,
        path: str,
        user_id: str,
        ttl_seconds: int = DEFAULT_MEDIA_TOKEN_TTL,
        *,
        now: float | None = None,
    ) -> tuple[int, str]:
        """Return (exp_timestamp, hex_signature) for a given path and user_id."""
        if not path.startswith("/"):
            raise ValueError("Signed path must start with '/'.")
        if not user_id:
            raise ValueError("user_id must not be empty.")
        clamped_ttl = max(1, min(int(ttl_seconds), MAX_MEDIA_TOKEN_TTL))
        current_time = time.time() if now is None else now
        exp = int(current_time) + clamped_ttl
        return exp, self._compute_signature(path, user_id, exp)

    def build_signed_url(
        self,
        path: str,
        user_id: str,
        ttl_seconds: int = DEFAULT_MEDIA_TOKEN_TTL,
        *,
        now: float | None = None,
    ) -> str:
        """Build a proxy URL with uid, exp, and sig query parameters."""
        exp, sig = self.sign_path(path, user_id, ttl_seconds=ttl_seconds, now=now)
        query = urlencode({"uid": user_id, "exp": exp, "sig": sig})
        return f"{path}?{query}"

    def sign_path_with_exp(
        self,
        path: str,
        user_id: str,
        exp: int,
        *,
        now: float | None = None,
    ) -> tuple[int, str]:
        """Sign path with an explicit expiration clamped to MAX_MEDIA_TOKEN_TTL."""
        if not path.startswith("/"):
            raise ValueError("Signed path must start with '/'.")
        if not user_id:
            raise ValueError("user_id must not be empty.")
        now_int = int(time.time() if now is None else now)
        effective_exp = min(int(exp), now_int + MAX_MEDIA_TOKEN_TTL)
        if effective_exp < now_int:
            raise ValueError("Expiration timestamp is already in the past.")
        return effective_exp, self._compute_signature(path, user_id, effective_exp)

    def build_signed_url_with_exp(
        self,
        path: str,
        user_id: str,
        exp: int,
        *,
        now: float | None = None,
    ) -> str:
        """Build a signed proxy URL preserving non-amplifying expiration."""
        effective_exp, sig = self.sign_path_with_exp(path, user_id, exp, now=now)
        query = urlencode({"uid": user_id, "exp": effective_exp, "sig": sig})
        return f"{path}?{query}"

    def verify_claims(
        self,
        path: str,
        user_id: str | None,
        exp: int | str | None,
        sig: str | None,
        *,
        now: float | None = None,
    ) -> SignedClaims | None:
        """Verify HMAC-SHA256 signature, expiration, and TTL upper bound."""
        if not path or not user_id or not sig or exp is None:
            return None
        try:
            exp_int = int(exp)
        except (TypeError, ValueError):
            return None

        now_int = int(time.time() if now is None else now)
        if exp_int < now_int:
            return None
        if exp_int > now_int + MAX_MEDIA_TOKEN_TTL + CLOCK_SKEW_LEEWAY_SECONDS:
            return None

        expected = self._compute_signature(path, user_id, exp_int)
        if not hmac.compare_digest(expected, sig):
            return None
        return SignedClaims(user_id=user_id, exp=exp_int, path=path)

    def verify(
        self,
        path: str,
        user_id: str | None,
        exp: int | str | None,
        sig: str | None,
        *,
        now: float | None = None,
    ) -> bool:
        """Verify HMAC-SHA256 signature and expiration in constant time."""
        return (
            self.verify_claims(path, user_id, exp, sig, now=now) is not None
        )
