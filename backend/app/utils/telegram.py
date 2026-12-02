"""Telegram and desktop notification helpers."""

import requests

from app import state
from app.api.client import TIMEOUT
from app.config import settings
from app.utils import toast
from app.utils.log import log


def notify(text: str) -> None:
    """Send a Telegram message if bot credentials are set.

    Does nothing when credentials are missing, and never raises,
    so a notification failure cannot break the attendance flow.

    Args:
        text: Message text to send.
    """
    token = settings.telegram_bot_token
    chat_id = settings.telegram_chat_id
    if not token or not chat_id:
        return
    try:
        response = requests.post(
            f"https://api.telegram.org/bot{token}/sendMessage",
            json={"chat_id": chat_id, "text": text},
            timeout=TIMEOUT,
        )
        if not response.ok:
            log(f"[WARN] Notifikasi Telegram gagal: HTTP {response.status_code}")
    except Exception as e:
        log(f"[WARN] Notifikasi Telegram gagal: {_redact(e, token)}")


def _redact(error: Exception, token: str) -> str:
    """Return an error's text with the bot token removed.

    A request exception embeds the full URL, and the Telegram bot API carries the
    token in that path. Writing the raw message would persist the secret to the
    log file, so the token is stripped before logging.

    Args:
        error: The caught request exception.
        token: Bot token to strip from the message.

    Returns:
        The error text with the token replaced, or a token-free summary when the
        raw message does not contain it.
    """
    text = str(error)
    if token and token in text:
        return text.replace(token, "[REDACTED]")
    return f"{type(error).__name__}: permintaan notifikasi gagal"


def log_notify(text: str) -> None:
    """Log a message and push it to the enabled notification channels.

    Args:
        text: Message text to log and send. Telegram and the desktop toast are
            skipped when the user turned that channel off. The leading log tag
            stays in the log file but is dropped from the notification so the
            message reads as plain copy.
    """
    log(text)
    display = _display_text(text)
    channels = state.get_channels()
    if channels["telegram"]:
        notify(display)
    if channels["windows"]:
        toast.show("Auto Absen", display)


def _display_text(text: str) -> str:
    """Strip a leading ``[TAG]`` log marker from a notification message.

    Args:
        text: Log line such as ``[OK] Absen terkirim``.

    Returns:
        The message without the marker, or the original text when it has none.
    """
    if text.startswith("[") and "] " in text:
        return text.split("] ", 1)[1]
    return text
