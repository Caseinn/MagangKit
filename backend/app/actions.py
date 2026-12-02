"""App-facing JSON actions.

Every function returns a plain dict that matches the app's frontend contract.
The HTTP server in ``backend/server`` never imports this module; it calls the
same actions through ``main.py`` and passes the JSON through. Keeping the
shape in one place means the app and the engine cannot drift.
"""

from datetime import timedelta

from app import scheduler, state
from app.auth.credentials import clear_credentials, get_username, store_credentials
from app.auth.sso import clear_token_cache
from app.channels import CHANNEL_BY_ID, CHANNELS
from app.commands import cmd_absen, manual_texts_missing, readiness_issues, skip_reason
from app.config import settings
from app.models.attendance import AttendanceService
from app.utils.time import now_wib, parse_time, today_str

REMINDER_ISSUE_KEYS = {"reminder_times", "telegram"}


def _require_time(value: str, label: str) -> str:
    """Return the trimmed time or raise when it is not ``HH:MM``.

    Args:
        value: Candidate time.
        label: Field name used in the error message.

    Returns:
        The trimmed, valid time.

    Raises:
        ValueError: When the value is not a valid ``HH:MM`` time.
    """
    if parse_time(value) is None:
        raise ValueError(f"{label} tidak valid, gunakan format HH:MM")
    return value.strip()


def _next_run_at(time_value: str) -> str | None:
    """Return the next occurrence of a clock time as an ISO timestamp.

    Args:
        time_value: Clock time in ``HH:MM`` format.

    Returns:
        The next timestamp at that time, or None when it cannot be parsed.
    """
    parsed = parse_time(time_value)
    if parsed is None:
        return None
    now = now_wib()
    target = now.replace(hour=parsed[0], minute=parsed[1], second=0, microsecond=0)
    if target <= now:
        target = target + timedelta(days=1)
    return target.isoformat()


def _today_activity(svc: AttendanceService) -> dict:
    """Return today's attendance state for the app.

    Args:
        svc: Authenticated attendance service.

    Returns:
        Today's state block, always present even when the engine call fails.
    """
    today = today_str()
    activity = {
        "approval": "",
        "clock_in": None,
        "created_at": None,
        "date": today,
        "holiday": None,
        "leave_reason": None,
        "state": "not_yet",
    }
    try:
        account = svc.me()
        entry = svc.get_log(today)
        if entry:
            activity["clock_in"] = entry.clock_in
            activity["state"] = "present"
        elif skip_reason(account):
            activity["state"] = "off_day"
    except Exception:
        pass
    return activity


def _telegram_configured(telegram: dict) -> bool:
    """Return whether both Telegram settings are present.

    Args:
        telegram: Telegram settings with ``bot_token`` and ``chat_id``.

    Returns:
        ``True`` when the bot token and chat id are both set.
    """
    return bool(telegram["bot_token"] and telegram["chat_id"])


def automation_payload() -> dict:
    """Return the Absen Otomatis screen payload.

    Returns:
        Clock-in time, daily log defaults, readiness issues, last/next run, the
        scheduler state, and today's state.
    """
    last = state.get_attendance_run()
    clock_in = state.get_clock_in_time()
    registered = scheduler.attendance_registered()
    info = scheduler.attendance_info()
    issues = [issue for issue in readiness_issues() if issue["key"] not in REMINDER_ISSUE_KEYS]
    return {
        "clock_in_time": clock_in,
        "daily_log": state.get_daily_log(),
        "issues": issues,
        "last_run_at": last["at"],
        "last_run_status": last["status"],
        "next_run_at": _next_run_at(clock_in),
        "scheduler_last_run_at": info["last_run_at"],
        "scheduler_last_result": info["last_result"],
        "scheduler_next_run_at": info["next_run_at"],
        "scheduler_state": scheduler.scheduler_state(registered),
        "today": _today_activity(AttendanceService()),
    }


def reminder_payload() -> dict:
    """Return the Pengingat Otomatis screen payload.

    Returns:
        Reminder channels, last/next run, scheduler state, and reminder times.
    """
    channels = state.get_channels()
    times = sorted(state.get_reminder_times())
    last = state.get_reminder_run()
    info = scheduler.reminder_info(times)
    next_at = _next_run_at(times[0]) if times else None
    return {
        "channels": [_channel_payload(channel, channels[channel.id]) for channel in CHANNELS],
        "last_run_at": last["at"],
        "last_run_sent": last["status"] == "sent",
        "next_run_at": next_at,
        "scheduler_last_run_at": info["last_run_at"],
        "scheduler_last_result": info["last_result"],
        "scheduler_next_run_at": info["next_run_at"],
        "scheduler_state": scheduler.reminder_state(times),
        "times": times,
    }


def _channel_payload(channel, enabled: bool) -> dict:
    """Describe one notification channel for the reminder screen.

    Args:
        channel: Registry entry for the channel.
        enabled: Whether the user turned the channel on.

    Returns:
        The channel's configured, enabled, id, label, and detail fields.
    """
    ready = channel.configured()
    return {
        "configured": ready,
        "detail": _channel_detail(ready, enabled, channel.ready_detail, channel.missing_detail),
        "enabled": enabled,
        "id": channel.id,
        "label": channel.label,
    }


def _channel_detail(ready: bool, enabled: bool, ready_text: str, missing_text: str) -> str:
    """Describe one notification channel for the reminder screen.

    Args:
        ready: Whether the channel is configured and usable.
        enabled: Whether the user turned the channel on.
        ready_text: Detail shown when the channel is ready and enabled.
        missing_text: Detail shown while the channel is not configured.

    Returns:
        The detail line that matches the channel state.
    """
    if not ready:
        return missing_text
    if not enabled:
        return "Nonaktif. Aktifkan untuk menerima pengingat."
    return ready_text


def set_channel(channel_id: str, enabled: bool) -> dict:
    """Enable or disable one notification channel.

    Args:
        channel_id: Channel to update, ``telegram`` or ``windows``.
        enabled: Whether reminders may use the channel.

    Returns:
        The refreshed reminder payload.

    Raises:
        ValueError: When the channel id is unknown.
    """
    state.set_channel(channel_id, enabled)
    return reminder_payload()


def credential_payload() -> dict:
    """Return whether a Siapkerja credential is configured.

    Returns:
        The credential status with ``configured`` and ``username``.
    """
    username = get_username()
    return {"configured": bool(username), "username": username}


def login_payload(username: str, password: str) -> dict:
    """Verify a Siapkerja credential against MagangHub and store it.

    The credential is only stored after MagangHub accepts it, so a rejected
    login never overwrites a working credential.

    Args:
        username: Siapkerja username or email.
        password: Siapkerja password.

    Returns:
        The authenticated username and participant name.

    Raises:
        ValueError: When either field is empty.
        Exception: When MagangHub rejects the credential or cannot be reached.
    """
    account_name = username.strip()
    if not account_name:
        raise ValueError("Email atau username wajib diisi")
    if not password:
        raise ValueError("Password wajib diisi")
    svc = AttendanceService(username=account_name, password=password)
    account = svc.me()
    store_credentials(account_name, password)
    clear_token_cache()
    return {"username": account_name, "name": account.name}


def clear_credential_payload() -> dict:
    """Remove the stored Siapkerja credential.

    Returns:
        The cleared credential status.
    """
    clear_credentials()
    clear_token_cache()
    return {"configured": False, "username": ""}


def telegram_payload() -> dict:
    """Return the Telegram bot settings, hiding the token.

    Returns:
        The chat id, whether it is configured, and a token hint.
    """
    telegram = state.get_telegram()
    token = telegram["bot_token"]
    hint = f"{token[:6]}\u2026{token[-4:]}" if token else ""
    return {
        "chat_id": telegram["chat_id"],
        "configured": _telegram_configured(telegram),
        "token_hint": hint,
    }


def save_telegram(bot_token: str, chat_id: str) -> dict:
    """Persist Telegram bot settings.

    Args:
        bot_token: Telegram bot token. Empty keeps the stored token.
        chat_id: Telegram chat id.

    Returns:
        The saved settings, hiding the token.

    Raises:
        ValueError: When the chat id is empty and no token is stored.
    """
    current = state.get_telegram()
    token = bot_token.strip() or current["bot_token"]
    chat = chat_id.strip()
    if not token:
        raise ValueError("Token bot Telegram wajib diisi")
    if not chat:
        raise ValueError("Chat ID Telegram wajib diisi")
    state.set_telegram(token, chat)
    return telegram_payload()


def clear_telegram() -> dict:
    """Remove the stored Telegram bot settings.

    Returns:
        The cleared settings.
    """
    state.clear_telegram()
    return telegram_payload()


def ntfy_payload() -> dict:
    """Return the ntfy settings.

    Returns:
        The server, topic, and whether both are set.
    """
    ntfy = state.get_ntfy()
    return {
        "configured": bool(ntfy["server"] and ntfy["topic"]),
        "server": ntfy["server"],
        "topic": ntfy["topic"],
    }


def save_ntfy(server: str, topic: str) -> dict:
    """Persist ntfy settings.

    An empty server falls back to the default server so a topic-only save never
    blanks it.

    Args:
        server: ntfy server base URL.
        topic: Topic the ntfy app subscribes to.

    Returns:
        The saved settings.

    Raises:
        ValueError: When the topic is empty.
    """
    clean_topic = topic.strip()
    if not clean_topic:
        raise ValueError("Topik ntfy wajib diisi")
    clean_server = server.strip() or settings.ntfy_server
    state.set_ntfy(clean_server, clean_topic)
    return ntfy_payload()


def clear_ntfy() -> dict:
    """Remove the stored ntfy topic.

    Returns:
        The cleared settings.
    """
    state.clear_ntfy()
    return ntfy_payload()


def set_clock_in_time(value: str) -> dict:
    """Persist a new clock-in time and reschedule the attendance task.

    Args:
        value: Clock-in time in ``HH:MM`` format.

    Returns:
        The refreshed automation payload.

    Raises:
        ValueError: When the time is invalid.
        OSError: When the scheduler cannot be updated.
    """
    valid = _require_time(value, "Jam absen")
    state.set_clock_in_time(valid)
    if scheduler.attendance_registered():
        scheduler.register_attendance(valid)
    return automation_payload()


def set_daily_log(texts: dict) -> dict:
    """Persist new daily log defaults.

    Args:
        texts: Daily log text keyed by field name.

    Returns:
        The refreshed automation payload.
    """
    state.set_daily_log(texts)
    return automation_payload()


def set_reminder_times(values: list[str]) -> dict:
    """Persist new reminder times.

    Args:
        values: Reminder times in ``HH:MM`` format.

    Returns:
        The refreshed reminder payload.

    Raises:
        ValueError: When no time is given or one is invalid.
    """
    unique = []
    for raw in values:
        value = raw.strip()
        if value and value not in unique:
            unique.append(_require_time(value, "Jam pengingat"))
    if not unique:
        raise ValueError("Minimal satu jam pengingat")
    ordered = sorted(unique)
    previous = state.get_reminder_times()
    enabled = scheduler.reminders_registered(previous)
    state.set_reminder_times(ordered)
    if enabled:
        scheduler.register_reminders(ordered, previous=previous)
    return reminder_payload()


def set_scheduler(enabled: bool) -> dict:
    """Register or remove the attendance task, then report the state.

    Args:
        enabled: Whether the attendance task should be registered.

    Returns:
        The resulting scheduler state.

    Raises:
        OSError: When the scheduler cannot be updated while enabling.
    """
    if enabled:
        scheduler.register_attendance(state.get_clock_in_time())
    else:
        scheduler.remove_attendance()
    return {"scheduler_state": scheduler.scheduler_state()}


def scheduler_status() -> dict:
    """Return the attendance task scheduler state without touching the network.

    Returns:
        The scheduler state, read from the operating system directly.
    """
    return {"scheduler_state": scheduler.scheduler_state()}


def set_reminder_scheduler(enabled: bool) -> dict:
    """Register or remove the reminder tasks, then report the state.

    Args:
        enabled: Whether the reminder tasks should be registered.

    Returns:
        The resulting scheduler state.

    Raises:
        OSError: When the scheduler cannot be updated while enabling.
    """
    times = state.get_reminder_times()
    if enabled:
        scheduler.register_reminders(times)
    else:
        scheduler.remove_reminders(times)
    return {"scheduler_state": scheduler.reminder_state(times)}


def _record_attendance_run(texts: dict) -> dict:
    """Submit today's attendance and record the outcome.

    Args:
        texts: Daily log text keyed by ``activity_log``, ``lesson_learned``,
            and ``obstacles``.

    Returns:
        The run result with ``date``, ``message``, ``sent``, and ``skipped``.
    """
    code = cmd_absen(AttendanceService(), texts=texts)
    sent = state.get_attendance_run()["status"] == "sent"
    skipped = code == 0 and not sent
    if sent:
        message = "Absen hari ini terkirim"
    elif skipped:
        message = "Absen hari ini dilewati"
    else:
        message = "Absen hari ini gagal dikirim"
    return {"date": today_str(), "message": message, "sent": sent, "skipped": skipped}


def run_absen_now() -> dict:
    """Run today's attendance through the engine and record the outcome.

    Returns:
        The run result with ``date``, ``message``, and ``sent``.
    """
    return _record_attendance_run(state.get_daily_log())


def submit_manual(texts: dict) -> dict:
    """Submit today's attendance using text typed in the manual form.

    Args:
        texts: Daily log text keyed by ``activity_log``, ``lesson_learned``,
            and ``obstacles``.

    Returns:
        The run result with ``date``, ``message``, and ``sent``.

    Raises:
        ValueError: When a required field is empty.
    """
    missing = manual_texts_missing(texts)
    if missing:
        raise ValueError(f"Kolom berikut wajib diisi: {', '.join(missing)}")
    return _record_attendance_run(texts)


def test_reminder(channel_id: str) -> dict:
    """Send a test reminder through one channel.

    Args:
        channel_id: Channel to test, one of the registry ids.

    Returns:
        The result with ``message`` and ``sent``.
    """
    channel = CHANNEL_BY_ID.get(channel_id)
    if channel is None:
        return {"message": "Saluran notifikasi tidak dikenal", "sent": False}
    stamp = now_wib().strftime("%H:%M")
    body = (
        "Saluran notifikasi siap digunakan.\n"
        f"Pesan tes dikirim dari halaman Pengaturan pukul {stamp} WIB."
    )
    return channel.test(body)


def dispatch(action: str, payload: dict) -> dict:
    """Run one app action and return its JSON payload.

    Args:
        action: Action name the app requested.
        payload: Request body, already parsed from JSON, possibly empty.

    Returns:
        The action's JSON payload.

    Raises:
        ValueError: When the action is unknown or its input is invalid.
    """
    if action == "automation":
        return automation_payload()
    if action == "reminder":
        return reminder_payload()
    if action == "credential":
        return credential_payload()
    if action == "login":
        return login_payload(
            str(payload.get("username", "")),
            str(payload.get("password", "")),
        )
    if action == "clear-credential":
        return clear_credential_payload()
    if action == "telegram":
        return telegram_payload()
    if action == "save-telegram":
        return save_telegram(
            str(payload.get("token", "")),
            str(payload.get("chat_id", "")),
        )
    if action == "clear-telegram":
        return clear_telegram()
    if action == "ntfy":
        return ntfy_payload()
    if action == "save-ntfy":
        return save_ntfy(
            str(payload.get("server", "")),
            str(payload.get("topic", "")),
        )
    if action == "clear-ntfy":
        return clear_ntfy()
    if action == "set-clock-in":
        return set_clock_in_time(str(payload.get("clock_in_time", "")))
    if action == "set-daily-log":
        return set_daily_log(payload)
    if action == "set-reminder-times":
        values = payload.get("times") or []
        return set_reminder_times([str(value) for value in values])
    if action == "scheduler":
        return set_scheduler(bool(payload.get("enabled", False)))
    if action == "scheduler-status":
        return scheduler_status()
    if action == "reminder-scheduler":
        return set_reminder_scheduler(bool(payload.get("enabled", False)))
    if action == "set-channel":
        return set_channel(
            str(payload.get("channel_id", "")),
            bool(payload.get("enabled", True)),
        )
    if action == "run-absen":
        return run_absen_now()
    if action == "submit-manual":
        return submit_manual(payload)
    if action == "test-reminder":
        return test_reminder(str(payload.get("channel_id", "")))
    raise ValueError(f"Aksi tidak dikenal: {action}")
