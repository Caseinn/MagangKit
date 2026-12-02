"""Credential resolution: OS keyring first, `.env` fallback."""

import json

import keyring
from keyring.errors import KeyringError

from app.config import settings

SERVICE_NAME = "auto-absen-maganghub"
TOKEN_SERVICE = "auto-absen-maganghub-token"
TOKEN_KEY = "access_token"


def _from_keyring(field: str) -> str:
    """Read a credential from the OS keyring, returning empty on any failure."""
    try:
        return keyring.get_password(SERVICE_NAME, field) or ""
    except KeyringError:
        return ""


def get_username() -> str:
    """Return the Siapkerja username from the keyring, or `.env` as fallback.

    Returns:
        The stored username, or an empty string when none is configured.
    """
    return _from_keyring("username") or settings.siapkerja_username


def get_password() -> str:
    """Return the Siapkerja password from the keyring, or `.env` as fallback.

    Returns:
        The stored password, or an empty string when none is configured.
    """
    return _from_keyring("password") or settings.siapkerja_password


def store_credentials(username: str, password: str) -> None:
    """Persist credentials in the OS keyring.

    Args:
        username: Siapkerja username.
        password: Siapkerja password.

    Raises:
        KeyringError: When the OS keyring rejects the write.
    """
    keyring.set_password(SERVICE_NAME, "username", username)
    keyring.set_password(SERVICE_NAME, "password", password)


def clear_credentials() -> None:
    """Remove stored credentials from the OS keyring, ignoring absent entries."""
    for field in ("username", "password"):
        try:
            keyring.delete_password(SERVICE_NAME, field)
        except KeyringError:
            continue


def read_cached_token(username: str) -> tuple[str, float] | None:
    """Read a shared access token stored in the OS keyring.

    The token is shared across engine workers so one login serves the whole app
    session. Any keyring or decoding failure is treated as a cache miss.

    Args:
        username: Username the caller expects the token to belong to.

    Returns:
        The token and its absolute expiry as an epoch timestamp, or None.
    """
    try:
        raw = keyring.get_password(TOKEN_SERVICE, TOKEN_KEY)
    except KeyringError:
        return None
    if not raw:
        return None
    try:
        data = json.loads(raw)
        token = str(data["token"])
        expires_at = float(data["expires_at"])
        owner = str(data.get("username", ""))
    except (ValueError, KeyError, TypeError):
        return None
    if owner and owner != username:
        return None
    return token, expires_at


def store_cached_token(username: str, token: str, expires_at: float) -> None:
    """Share an access token with every engine worker through the OS keyring.

    Args:
        username: Username the token belongs to.
        token: Access token to cache.
        expires_at: Absolute expiry as an epoch timestamp.
    """
    payload = json.dumps({"token": token, "expires_at": expires_at, "username": username})
    try:
        keyring.set_password(TOKEN_SERVICE, TOKEN_KEY, payload)
    except KeyringError:
        return


def clear_cached_token() -> None:
    """Remove the shared token from the OS keyring, ignoring an absent entry."""
    try:
        keyring.delete_password(TOKEN_SERVICE, TOKEN_KEY)
    except KeyringError:
        return
