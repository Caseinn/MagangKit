"""Persisted state the app edits at runtime.

Values the app lets the user change (clock-in time, reminder times, the daily
log defaults, and the Telegram bot settings) are stored in a small JSON file.
The file is seeded from the environment on first read, so an existing `.env`
keeps working, and the user's edits survive a restart without rewriting `.env`.
The Siapkerja credential is never stored here; it lives in the OS keyring.
"""

import json

from app.config import PROJECT_DIR, settings

STATE_FILE = PROJECT_DIR / "app-state.json"


def _defaults() -> dict:
    """Return the initial state seeded from the environment.

    Returns:
        App state with clock-in time, reminder times, daily log defaults, and
        Telegram settings taken from ``settings``.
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
            "bot_token": settings.telegram_bot_token,
            "chat_id": settings.telegram_chat_id,
        },
        "channels": {"telegram": True, "windows": True},
        "last_run": {"at": None, "status": "never"},
        "last_reminder_run": {"at": None, "status": "never"},
    }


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
        state.update(stored)
    return state


def _write(state: dict) -> None:
    """Persist the state to disk.

    Args:
        state: Complete state to write.

    Raises:
        OSError: When the file cannot be written.
    """
    STATE_FILE.write_text(
        json.dumps(state, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def apply_overrides() -> None:
    """Overlay the persisted state onto the global settings.

    The engine reads ``clock_in_time``, the reminder times, the daily log, and
    the Telegram settings from ``settings``. The app edits those through this
    module, so applying the persisted state onto ``settings`` keeps every engine
    action in sync with what the user last saved.
    """
    state = _read()
    settings.clock_in_time = state["clock_in_time"]
    settings.reminder_times = ",".join(state["reminder_times"])
    settings.activity_log = state["daily_log"]["activity_log"]
    settings.lesson_learned = state["daily_log"]["lesson_learned"]
    settings.obstacles = state["daily_log"]["obstacles"]
    settings.telegram_bot_token = state["telegram"]["bot_token"]
    settings.telegram_chat_id = state["telegram"]["chat_id"]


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
        Telegram settings with ``bot_token`` and ``chat_id``.
    """
    return dict(_read()["telegram"])


def get_channels() -> dict[str, bool]:
    """Return whether each notification channel is enabled.

    Returns:
        Channel state keyed by ``telegram`` and ``windows``. A channel missing
        from an older state file defaults to enabled.
    """
    channels = {"telegram": True, "windows": True}
    stored = _read().get("channels")
    if isinstance(stored, dict):
        for name in channels:
            if name in stored:
                channels[name] = bool(stored[name])
    return channels


def set_channel(channel_id: str, enabled: bool) -> None:
    """Persist whether one notification channel is enabled.

    Args:
        channel_id: Channel to update, ``telegram`` or ``windows``.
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

    Args:
        bot_token: Telegram bot token.
        chat_id: Telegram chat id.

    Raises:
        OSError: When the state cannot be written.
    """
    state = _read()
    state["telegram"] = {"bot_token": bot_token, "chat_id": chat_id}
    _write(state)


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
