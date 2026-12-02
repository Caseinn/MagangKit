"""Persisted state the app edits at runtime.

Values the app lets the user change (clock-in time, reminder times, the daily
log defaults, and the Telegram chat id) are stored in a small JSON file. The
file is seeded from the environment on first read, so an existing `.env` keeps
working, and the user's edits survive a restart without rewriting `.env`.

Neither secret is stored in this file: the Siapkerja credential and the Telegram
bot token live in the OS keyring.
"""

import json

from app.auth.credentials import (
    clear_telegram_token,
    get_telegram_token,
    store_telegram_token,
)
from app.channels import CHANNEL_IDS
from app.config import settings
from app.paths import data_dir
from app.utils.permissions import restrict_to_current_user

STATE_FILE = data_dir() / "app-state.json"


def _default_channels() -> dict[str, bool]:
    """Return every channel id mapped to a disabled state.

    A fresh install must not notify anyone until the user configures a channel
    and turns it on, so every channel starts off.

    Returns:
        Channel state keyed by the registry ids, all ``False``.
    """
    return {channel_id: False for channel_id in CHANNEL_IDS}


def _defaults() -> dict:
    """Return the initial state seeded from the environment.

    Returns:
        App state with clock-in time, reminder times, daily log defaults, and
        the Telegram chat id taken from ``settings``. The bot token is not part
        of this state; it is read from the OS keyring.
    """
    return {
        "clock_in_time": settings.clock_in_time,
        "reminder_times": [part for part in settings.reminder_times.split(",") if part.strip()],
        "daily_log": {
            "activity_log": settings.activity_log,
            "lesson_learned": settings.lesson_learned,
            "obstacles": settings.obstacles,
        },
        "telegram": {
            "chat_id": settings.telegram_chat_id,
        },
        "ntfy": {
            "server": settings.ntfy_server,
            "topic": settings.ntfy_topic,
        },
        "channels": _default_channels(),
        "last_run": {"at": None, "status": "never"},
        "last_reminder_run": {"at": None, "status": "never"},
    }


def _migrate_legacy_token(stored: dict) -> None:
    """Move a token an older state file carried into the OS keyring.

    Older builds stored the bot token beside the chat id. When the keyring holds
    no token yet, the legacy value is written to the keyring once so an upgrade
    keeps the configured bot working, then the plaintext copy is removed.

    Args:
        stored: Raw state loaded from disk, before scrubbing.
    """
    telegram = stored.get("telegram")
    if not isinstance(telegram, dict):
        return
    legacy = str(telegram.get("bot_token") or "")
    if legacy and not get_telegram_token():
        store_telegram_token(legacy)


def _scrub_secret(stored: dict) -> dict:
    """Remove any token an older state file still carries.

    Args:
        stored: State loaded from disk.

    Returns:
        The same state with any ``telegram.bot_token`` removed.
    """
    telegram = stored.get("telegram")
    if isinstance(telegram, dict) and "bot_token" in telegram:
        telegram.pop("bot_token", None)
    return stored


def _read() -> dict:
    """Read the persisted state, falling back to the seeded defaults.

    Returns:
        The stored state merged over the defaults, so a missing key still has a
        value.
    """
    state = _defaults()
    try:
        stored = json.loads(STATE_FILE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return state
    if isinstance(stored, dict):
        _migrate_legacy_token(stored)
        state.update(_scrub_secret(stored))
    return state


def _write(state: dict) -> None:
    """Persist the state to disk with user-only permissions.

    Args:
        state: Complete state to write. Any stray ``bot_token`` is dropped so a
        secret can never be written to the plaintext file.

    Raises:
        OSError: When the file cannot be written.
    """
    _scrub_secret(state)
    STATE_FILE.write_text(
        json.dumps(state, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    restrict_to_current_user(STATE_FILE)


def apply_overrides() -> None:
    """Overlay the persisted state onto the global settings.

    The engine reads ``clock_in_time``, the reminder times, the daily log, and
    the Telegram settings from ``settings``. The app edits those through this
    module, so applying the persisted state onto ``settings`` keeps every engine
    action in sync with what the user last saved. The bot token comes from the
    OS keyring, and an empty keyring falls back to the `.env` seed.
    """
    state = _read()
    settings.clock_in_time = state["clock_in_time"]
    settings.reminder_times = ",".join(state["reminder_times"])
    settings.activity_log = state["daily_log"]["activity_log"]
    settings.lesson_learned = state["daily_log"]["lesson_learned"]
    settings.obstacles = state["daily_log"]["obstacles"]
    settings.telegram_chat_id = state["telegram"]["chat_id"]
    settings.telegram_bot_token = get_telegram_token()
    settings.ntfy_server = state["ntfy"]["server"]
    settings.ntfy_topic = state["ntfy"]["topic"]


def get_clock_in_time() -> str:
    """Return the configured clock-in time.

    Returns:
        Clock-in time in ``HH:MM`` format.
    """
    return _read()["clock_in_time"]


def get_reminder_times() -> list[str]:
    """Return the configured reminder times.

    Returns:
        Reminder times in ``HH:MM`` format.
    """
    return list(_read()["reminder_times"])


def get_daily_log() -> dict:
    """Return the saved daily log defaults.

    Returns:
        Daily log text keyed by ``activity_log``, ``lesson_learned``, and
        ``obstacles``.
    """
    return dict(_read()["daily_log"])


def get_telegram() -> dict:
    """Return the saved Telegram bot settings.

    Returns:
        Telegram settings with ``bot_token`` (from the OS keyring) and
        ``chat_id``.
    """
    telegram = dict(_read()["telegram"])
    telegram["bot_token"] = get_telegram_token()
    return telegram


def get_channels() -> dict[str, bool]:
    """Return whether each notification channel is enabled.

    Returns:
        Channel state keyed by every id in the channel registry. A channel the
        state file does not mention yet, such as one added by an upgrade, starts
        disabled like a fresh install.
    """
    channels = _default_channels()
    stored = _read().get("channels")
    if isinstance(stored, dict):
        for name in channels:
            if name in stored:
                channels[name] = bool(stored[name])
    return channels


def set_channel(channel_id: str, enabled: bool) -> None:
    """Persist whether one notification channel is enabled.

    Args:
        channel_id: Channel to update, one of the registry ids.
        enabled: Whether reminders may use the channel.

    Raises:
        ValueError: When the channel id is unknown.
        OSError: When the state cannot be written.
    """
    channels = get_channels()
    if channel_id not in channels:
        raise ValueError(f"Saluran notifikasi tidak dikenal: {channel_id}")
    channels[channel_id] = enabled
    state = _read()
    state["channels"] = channels
    _write(state)


def get_ntfy() -> dict:
    """Return the saved ntfy settings.

    Returns:
        ntfy settings with ``server`` and ``topic``.
    """
    return dict(_read()["ntfy"])


def set_ntfy(server: str, topic: str) -> None:
    """Persist new ntfy settings.

    Args:
        server: ntfy server base URL.
        topic: Topic that the ntfy app subscribes to.

    Raises:
        OSError: When the state cannot be written.
    """
    state = _read()
    state["ntfy"] = {"server": server, "topic": topic}
    _write(state)


def clear_ntfy() -> None:
    """Remove the ntfy topic, keeping the default server."""
    state = _read()
    state["ntfy"] = {"server": settings.ntfy_server, "topic": ""}
    _write(state)


def set_clock_in_time(value: str) -> None:
    """Persist a new clock-in time.

    Args:
        value: Clock-in time in ``HH:MM`` format.

    Raises:
        OSError: When the state cannot be written.
    """
    state = _read()
    state["clock_in_time"] = value
    _write(state)


def set_reminder_times(values: list[str]) -> None:
    """Persist new reminder times.

    Args:
        values: Reminder times in ``HH:MM`` format.

    Raises:
        OSError: When the state cannot be written.
    """
    state = _read()
    state["reminder_times"] = values
    _write(state)


def set_daily_log(texts: dict) -> None:
    """Persist new daily log defaults.

    Args:
        texts: Daily log text keyed by field name.

    Raises:
        OSError: When the state cannot be written.
    """
    state = _read()
    state["daily_log"] = {
        "activity_log": texts.get("activity_log", ""),
        "lesson_learned": texts.get("lesson_learned", ""),
        "obstacles": texts.get("obstacles", ""),
    }
    _write(state)


def set_telegram(bot_token: str, chat_id: str) -> None:
    """Persist new Telegram bot settings.

    The chat id goes to the plaintext state file; the bot token goes to the OS
    keyring. An empty token leaves the stored token unchanged so a chat-id-only
    save never erases it.

    Args:
        bot_token: Telegram bot token. Empty keeps the stored token.
        chat_id: Telegram chat id.

    Raises:
        OSError: When the state cannot be written.
    """
    state = _read()
    state["telegram"] = {"chat_id": chat_id}
    _write(state)
    store_telegram_token(bot_token)


def clear_telegram() -> None:
    """Remove the Telegram chat id and the bot token.

    The chat id lives in the state file and the token in the OS keyring, so both
    are cleared together.
    """
    state = _read()
    state["telegram"] = {"chat_id": ""}
    _write(state)
    clear_telegram_token()


def _get_run(key: str) -> dict:
    """Return a stored run record.

    Args:
        key: State key holding the run record.

    Returns:
        The record with ``at`` (ISO timestamp or None) and ``status``.
    """
    return dict(_read()[key])


def _set_run(key: str, at: str | None, status: str) -> None:
    """Persist a run record.

    Args:
        key: State key holding the run record.
        at: ISO timestamp of the run, or None.
        status: Run status such as ``sent``, ``skipped``, or ``failed``.

    Raises:
        OSError: When the state cannot be written.
    """
    state = _read()
    state[key] = {"at": at, "status": status}
    _write(state)


def get_attendance_run() -> dict:
    """Return the last attendance run outcome.

    Returns:
        The last attendance run with ``at`` and ``status``.
    """
    return _get_run("last_run")


def set_attendance_run(at: str | None, status: str) -> None:
    """Persist the last attendance run outcome.

    Args:
        at: ISO timestamp of the run, or None.
        status: Run status such as ``sent``, ``skipped``, or ``failed``.

    Raises:
        OSError: When the state cannot be written.
    """
    _set_run("last_run", at, status)


def get_reminder_run() -> dict:
    """Return the last reminder run outcome.

    Returns:
        The last reminder run with ``at`` and ``status``.
    """
    return _get_run("last_reminder_run")


def set_reminder_run(at: str | None, status: str) -> None:
    """Persist the last reminder run outcome.

    Args:
        at: ISO timestamp of the run, or None.
        status: Run status such as ``sent``, ``skipped``, or ``failed``.

    Raises:
        OSError: When the state cannot be written.
    """
    _set_run("last_reminder_run", at, status)
