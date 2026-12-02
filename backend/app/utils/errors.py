"""Classification helpers for errors shown to the user."""

import traceback

from app.utils.log import log

GENERIC_ERROR = "Terjadi kesalahan. Coba lagi."


class UserError(Exception):
    """An error whose message is written for the user and safe to show."""


def user_error_text(exc: Exception, fallback: str = GENERIC_ERROR) -> str:
    """Return a message that is safe to show, logging the internal detail.

    ``UserError`` and ``ValueError`` carry copy written for the user, so their
    message passes through. An error with a ``status_code`` is an upstream API
    failure; it is logged with its traceback and replaced by a message keyed by
    the status. Every other exception is logged and replaced by the fallback,
    so a stack trace or internal detail never reaches a notification.

    Args:
        exc: The caught exception.
        fallback: Message used when the exception is not user-facing.

    Returns:
        A user-facing message with no internal detail.
    """
    if isinstance(exc, (UserError, ValueError)):
        return str(exc)
    status = getattr(exc, "status_code", None)
    log(f"[FAIL] {type(exc).__name__}: {exc}")
    log(traceback.format_exc())
    if isinstance(status, int):
        return _api_status_message(status)
    return fallback


def _api_status_message(status: int) -> str:
    """Return a friendly message for an upstream API status code.

    Args:
        status: HTTP status returned by the MagangHub API.

    Returns:
        A message that describes the failure without the raw response body.
    """
    if status == 401:
        return "Sesi MagangHub berakhir. Silakan login lagi."
    if status == 403:
        return "Akun tidak memiliki akses ke data ini."
    if status == 404:
        return "Data tidak ditemukan di MagangHub."
    if status == 429:
        return "Terlalu banyak permintaan. Coba lagi nanti."
    if 500 <= status <= 599:
        return "Server MagangHub sedang bermasalah. Coba lagi nanti."
    return GENERIC_ERROR
