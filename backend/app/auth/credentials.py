"""Secret storage: Siapkerja credentials and the Telegram bot token.

Every app secret lives in the OS keyring under one service name. Each field is
read through the same helper, and a `.env` fallback applies only to the
Siapkerja credential so a headless scheduler or CLI can run from a seed.
"""

import json

import keyring
from keyring.errors import KeyringError

from app.config import settings

SERVICE_NAME = "auto-absen-maganghub"
TOKEN_SERVICE = "auto-absen-maganghub-token"
TOKEN_KEY = "access_token"
TELEGRAM_TOKEN_KEY = "telegram_bot_token"


def _read(key: str, service: str = SERVICE_NAME) -> str:
    """Read one secret from the OS keyring, returning empty on any failure.

    Args:
        key: Keyring entry name.
        service: Keyring service name.

    Returns:
        The stored secret, or an empty string when absent or unreadable.
    """
    try:
        return keyring.get_password(service, key) or ""
    except KeyringError:
        return ""


def _write(key: str, value: str, service: str = SERVICE_NAME) -> bool:
    """Write one secret to the OS keyring. An empty value deletes the entry.

    Args:
        key: Keyring entry name.
        value: Secret to store.
        service: Keyring service name.

    Returns:
        ``True`` when the keyring accepted the write, ``False`` otherwise.
    """
    if not value:
        return _delete(key, service)
    try:
        keyring.set_password(service, key, value)
        return True
    except KeyringError:
        return False


def _delete(key: str, service: str = SERVICE_NAME) -> bool:
    """Remove one secret from the OS keyring, ignoring an absent entry.

    Args:
        key: Keyring entry name.
        service: Keyring service name.

    Returns:
        ``True`` when the delete did not fail.
    """
    try:
        keyring.delete_password(service, key)
    except KeyringError:
        pass
    return True


def get_username() -> str:
    """Return the Siapkerja username from the keyring, or `.env` as fallback.

    Returns:
        The stored username, or an empty string when none is configured.
    """
    return _read("username") or settings.siapkerja_username


def get_password() -> str:
    """Return the Siapkerja password from the keyring, or `.env` as fallback.

    Returns:
        The stored password, or an empty string when none is configured.
    """
    return _read("password") or settings.siapkerja_password


def store_credentials(username: str, password: str) -> None:
    """Persist credentials in the OS keyring.

    Args:
        username: Siapkerja username.
        password: Siapkerja password.
    """
    _write("username", username)
    _write("password", password)


def clear_credentials() -> None:
    """Remove stored credentials from the OS keyring, ignoring absent entries."""
    _delete("username")
    _delete("password")


def get_telegram_token() -> str:
    """Return the Telegram bot token from the keyring, or `.env` as fallback.

    Returns:
        The stored token, or an empty string when none is configured.
    """
    return _read(TELEGRAM_TOKEN_KEY) or settings.telegram_bot_token


def store_telegram_token(token: str) -> None:
    """Persist the Telegram bot token in the OS keyring.

    Args:
        token: Bot token. Empty leaves the stored token unchanged.
    """
    if token:
        _write(TELEGRAM_TOKEN_KEY, token)


def clear_telegram_token() -> None:
    """Remove the Telegram bot token from the OS keyring."""
    _delete(TELEGRAM_TOKEN_KEY)


def read_cached_token(username: str) -> tuple[str, float] | None:
    """Read a shared access token stored in the OS keyring.

    The token is shared across engine workers so one login serves the whole app
    session. Any keyring or decoding failure is treated as a cache miss.

    Args:
        username: Username the caller expects the token to belong to.

    Returns:
        The token and its absolute expiry as an epoch timestamp, or None.
    """
    raw = _read(TOKEN_KEY, TOKEN_SERVICE)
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
    _write(TOKEN_KEY, payload, TOKEN_SERVICE)


def clear_cached_token() -> None:
    """Remove the shared token from the OS keyring, ignoring an absent entry."""
    _delete(TOKEN_KEY, TOKEN_SERVICE)
