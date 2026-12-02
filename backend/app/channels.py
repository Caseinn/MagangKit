"""Notification channel registry.

Each reminder channel is described once here: how to tell whether it is
configured, how to send a message through it, and the copy shown on the
Pengingat screen. Adding a channel means adding one entry to ``CHANNELS``;
the state file, the API, and the screen all read this registry instead of
keeping their own list.
"""

from collections.abc import Callable
from dataclasses import dataclass

import requests

from app.api.client import TIMEOUT
from app.utils import toast
from app.utils.log import log


@dataclass(frozen=True)
class Channel:
    """One place a reminder can be delivered."""

    id: str
    label: str
    configured: Callable[[], bool]
    send: Callable[[str], bool]
    ready_detail: str
    missing_detail: str
    test_ready: str
    test_missing: str
    test_failed: str

    def test(self, body: str) -> dict:
        """Send a test message and describe the outcome.

        Args:
            body: Message text to send.

        Returns:
            A payload with ``message`` and ``sent``.
        """
        if not self.configured():
            return {"message": self.test_missing, "sent": False}
        if self.send(body):
            return {"message": self.test_ready, "sent": True}
        return {"message": self.test_failed, "sent": False}


def _telegram_config() -> dict:
    """Return the stored Telegram settings.

    Returns:
        Settings with ``bot_token`` and ``chat_id``.
    """
    from app import state

    return state.get_telegram()


def _telegram_configured() -> bool:
    """Report whether the Telegram bot token and chat id are set.

    Returns:
        ``True`` when both Telegram settings are present.
    """
    telegram = _telegram_config()
    return bool(telegram["bot_token"] and telegram["chat_id"])


def _send_telegram(text: str) -> bool:
    """Send one message through the Telegram bot.

    Args:
        text: Message text.

    Returns:
        ``True`` when Telegram accepted the message.
    """
    from app.utils.telegram import notify

    telegram = _telegram_config()
    return notify(text, token=telegram["bot_token"], chat_id=telegram["chat_id"])


def _ntfy_config() -> dict:
    """Return the stored ntfy settings.

    Returns:
        Settings with ``server`` and ``topic``.
    """
    from app import state

    return state.get_ntfy()


def _ntfy_configured() -> bool:
    """Report whether the ntfy server and topic are set.

    Returns:
        ``True`` when both ntfy settings are present.
    """
    ntfy = _ntfy_config()
    return bool(ntfy["server"] and ntfy["topic"])


def _send_ntfy(text: str) -> bool:
    """Publish one message to the configured ntfy topic.

    The error log never repeats the exception text, because the request URL
    carries the topic and the topic is the shared secret of a public ntfy
    server.

    Args:
        text: Message text.

    Returns:
        ``True`` when ntfy accepted the message.
    """
    ntfy = _ntfy_config()
    if not (ntfy["server"] and ntfy["topic"]):
        return False
    url = f"{ntfy['server'].rstrip('/')}/{ntfy['topic']}"
    try:
        response = requests.post(url, data=text.encode("utf-8"), timeout=TIMEOUT)
    except Exception as exc:
        log(f"[WARN] Notifikasi ntfy gagal: {type(exc).__name__}")
        return False
    if not response.ok:
        log(f"[WARN] Notifikasi ntfy gagal: HTTP {response.status_code}")
        return False
    return True


def _send_windows(text: str) -> bool:
    """Show one Windows toast.

    Args:
        text: Toast body.

    Returns:
        ``True`` when Windows accepted the toast.
    """
    return toast.show("Auto Absen", text)


CHANNELS = (
    Channel(
        id="telegram",
        label="Telegram",
        configured=lambda: _telegram_configured(),
        send=lambda text: _send_telegram(text),
        ready_detail="Pengingat dan hasil absen dikirim lewat bot ini.",
        missing_detail="Token bot dan Chat ID diisi di Pengaturan.",
        test_ready="Pesan tes Telegram berhasil dikirim",
        test_missing="Notifikasi Telegram belum dikonfigurasi",
        test_failed="Pesan tes Telegram gagal dikirim",
    ),
    Channel(
        id="ntfy",
        label="ntfy",
        configured=lambda: _ntfy_configured(),
        send=lambda text: _send_ntfy(text),
        ready_detail="Pengingat dan hasil absen dikirim ke topik ntfy Anda.",
        missing_detail="Server dan topik ntfy diisi di Pengaturan.",
        test_ready="Pesan tes ntfy berhasil dikirim",
        test_missing="ntfy belum dikonfigurasi",
        test_failed="Pesan tes ntfy gagal dikirim",
    ),
    Channel(
        id="windows",
        label="Notifikasi Windows",
        configured=lambda: toast.available(),
        send=lambda text: _send_windows(text),
        ready_detail="Pengingat tampil saat Anda login ke perangkat ini.",
        missing_detail="Notifikasi Windows tidak tersedia di perangkat ini.",
        test_ready="Notifikasi tes Windows berhasil ditampilkan",
        test_missing="Notifikasi Windows tidak tersedia di perangkat ini",
        test_failed="Notifikasi Windows gagal ditampilkan",
    ),
)

CHANNEL_IDS = tuple(channel.id for channel in CHANNELS)
CHANNEL_BY_ID = {channel.id: channel for channel in CHANNELS}
