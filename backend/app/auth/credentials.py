"""Credential resolution: OS keyring first, `.env` fallback."""

import keyring
from keyring.errors import KeyringError

from app.config import settings

SERVICE_NAME = "auto-absen-maganghub"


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
