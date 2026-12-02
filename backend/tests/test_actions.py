"""Tests for the app JSON actions."""

import pytest

import app.actions as actions
import app.channels as channels
import app.state as state


@pytest.fixture(autouse=True)
def no_scheduler(monkeypatch):
    """Keep tests away from the real Windows task scheduler."""
    monkeypatch.setattr(actions.scheduler, "attendance_registered", lambda: False)
    monkeypatch.setattr(actions.scheduler, "scheduler_state", lambda registered=None: "missing")
    monkeypatch.setattr(actions.scheduler, "register_attendance", lambda value: None)
    monkeypatch.setattr(actions.scheduler, "remove_attendance", lambda: None)
    monkeypatch.setattr(actions.scheduler, "reminders_registered", lambda times: False)
    monkeypatch.setattr(actions.scheduler, "register_reminders", lambda times, previous=None: None)
    monkeypatch.setattr(actions.scheduler, "remove_reminders", lambda times: None)
    monkeypatch.setattr(actions.scheduler, "reminder_state", lambda times: "missing")
    monkeypatch.setattr(
        actions.scheduler,
        "attendance_info",
        lambda: {"last_result": None, "last_run_at": None, "next_run_at": None},
    )
    monkeypatch.setattr(
        actions.scheduler,
        "reminder_info",
        lambda times: {"last_result": None, "last_run_at": None, "next_run_at": None},
    )


def test_credential_payload_reports_stored_username(monkeypatch):
    monkeypatch.setattr(actions, "get_username", lambda: "peserta")
    assert actions.credential_payload() == {"configured": True, "username": "peserta"}


def test_reminder_channels_start_disabled():
    payload = actions.reminder_payload()
    enabled = {channel["id"]: channel["enabled"] for channel in payload["channels"]}
    assert enabled == {"telegram": False, "ntfy": False, "windows": False}


def test_set_channel_persists_the_toggle():
    payload = actions.set_channel("windows", False)
    channel = next(item for item in payload["channels"] if item["id"] == "windows")
    assert channel["enabled"] is False
    assert state.get_channels()["windows"] is False


def test_set_channel_rejects_unknown_channel():
    with pytest.raises(ValueError):
        actions.set_channel("email", True)


def test_automation_payload_excludes_reminder_issues(monkeypatch):
    monkeypatch.setattr(
        actions,
        "readiness_issues",
        lambda: [
            {"key": "credentials", "message": "Kredensial kosong"},
            {"key": "telegram", "message": "Telegram belum diatur"},
            {"key": "reminder_times", "message": "Jam pengingat salah"},
        ],
    )
    monkeypatch.setattr(actions.AttendanceService, "me", lambda self: object())
    monkeypatch.setattr(actions, "skip_reason", lambda account: None)
    payload = actions.automation_payload()
    assert [issue["key"] for issue in payload["issues"]] == ["credentials"]


def test_login_rejects_empty_username():
    with pytest.raises(ValueError):
        actions.login_payload("", "sandi")


def test_login_rejects_empty_password():
    with pytest.raises(ValueError):
        actions.login_payload("peserta", "")


def test_login_verifies_then_stores(monkeypatch):
    stored = []
    monkeypatch.setattr(actions, "store_credentials", lambda u, p: stored.append((u, p)))
    monkeypatch.setattr(
        actions.AttendanceService,
        "me",
        lambda self: type("Account", (), {"name": "Peserta"})(),
    )
    result = actions.login_payload("peserta", "sandi")
    assert result == {"username": "peserta", "name": "Peserta"}
    assert stored == [("peserta", "sandi")]


def test_login_does_not_store_when_rejected(monkeypatch):
    stored = []
    monkeypatch.setattr(actions, "store_credentials", lambda u, p: stored.append((u, p)))

    def _raise(self):
        raise RuntimeError("kredensial salah")

    monkeypatch.setattr(actions.AttendanceService, "me", _raise)
    with pytest.raises(RuntimeError):
        actions.login_payload("peserta", "salah")
    assert stored == []


def test_set_clock_in_time_persists_valid_value():
    payload = actions.set_clock_in_time("07:15")
    assert payload["clock_in_time"] == "07:15"
    assert state.get_clock_in_time() == "07:15"


def test_set_clock_in_time_rejects_invalid():
    with pytest.raises(ValueError):
        actions.set_clock_in_time("25:00")


def test_set_reminder_times_sorts_and_dedupes():
    payload = actions.set_reminder_times(["21:00", "08:00", "21:00"])
    assert payload["times"] == ["08:00", "21:00"]


def test_set_reminder_times_requires_at_least_one():
    with pytest.raises(ValueError):
        actions.set_reminder_times([])


def test_telegram_hint_hides_token(monkeypatch):
    state.set_telegram("123456:ABCDEFGH", "999")
    payload = actions.telegram_payload()
    assert payload["configured"] is True
    assert payload["chat_id"] == "999"
    assert payload["token_hint"].startswith("123456")
    assert "ABCDEFGH" not in payload["token_hint"]


def test_save_telegram_keeps_existing_token_when_blank():
    state.set_telegram("keepme:XYZ", "1")
    payload = actions.save_telegram("", "2")
    assert payload["chat_id"] == "2"
    assert state.get_telegram()["bot_token"] == "keepme:XYZ"


def test_save_telegram_requires_chat_id():
    with pytest.raises(ValueError):
        actions.save_telegram("token:abc", "")


def test_save_ntfy_requires_topic():
    with pytest.raises(ValueError):
        actions.save_ntfy("https://ntfy.sh", "")


def test_save_ntfy_falls_back_to_default_server():
    payload = actions.save_ntfy("", "contoh-topik")
    assert payload == {
        "configured": True,
        "server": state.settings.ntfy_server,
        "topic": "contoh-topik",
    }


def test_clear_ntfy_empties_topic():
    actions.save_ntfy("https://ntfy.sh", "contoh-topik")
    payload = actions.clear_ntfy()
    assert payload["configured"] is False
    assert payload["topic"] == ""


def test_dispatch_unknown_action():
    with pytest.raises(ValueError):
        actions.dispatch("nope", {})


def test_scheduler_status_reads_state(monkeypatch):
    monkeypatch.setattr(actions.scheduler, "scheduler_state", lambda: "active")
    assert actions.scheduler_status() == {"scheduler_state": "active"}
    assert actions.dispatch("scheduler-status", {}) == {"scheduler_state": "active"}


def test_run_absen_now_records_sent(monkeypatch):
    monkeypatch.setattr(actions, "AttendanceService", lambda: object())

    def _cmd(svc, texts=None):
        state.set_attendance_run("2026-01-01T16:00:00+07:00", "sent")
        return 0

    monkeypatch.setattr(actions, "cmd_absen", _cmd)
    result = actions.run_absen_now()
    assert result["sent"] is True
    assert result["message"] == "Absen hari ini terkirim"


def test_run_absen_now_reports_skipped(monkeypatch):
    monkeypatch.setattr(actions, "AttendanceService", lambda: object())

    def _cmd(svc, texts=None):
        state.set_attendance_run("2026-01-01T16:00:00+07:00", "skipped")
        return 0

    monkeypatch.setattr(actions, "cmd_absen", _cmd)
    result = actions.run_absen_now()
    assert result["sent"] is False
    assert result["message"] == "Absen hari ini dilewati"


def test_reminder_payload_uses_reminder_run(monkeypatch):
    state.set_attendance_run("2026-01-01T00:00:00+07:00", "sent")
    state.set_reminder_run("2026-01-02T00:00:00+07:00", "skipped")
    payload = actions.reminder_payload()
    assert payload["last_run_at"] == "2026-01-02T00:00:00+07:00"
    assert payload["last_run_sent"] is False


def test_reminder_channels_follow_toast_availability(monkeypatch):
    monkeypatch.setattr(channels.toast, "available", lambda: False)
    payload = actions.reminder_payload()
    windows = next(channel for channel in payload["channels"] if channel["id"] == "windows")
    assert windows["configured"] is False


def test_test_reminder_windows_shows_toast(monkeypatch):
    calls = []
    monkeypatch.setattr(
        channels.toast,
        "show",
        lambda title, message: calls.append((title, message)) or True,
    )
    result = actions.test_reminder("windows")
    assert result == {"message": "Notifikasi tes Windows berhasil ditampilkan", "sent": True}
    assert calls[0][0] == "Auto Absen"
    assert "Saluran notifikasi siap digunakan." in calls[0][1]
    assert calls[0][1].endswith("WIB.")


def test_test_reminder_windows_reports_failure(monkeypatch):
    monkeypatch.setattr(channels.toast, "show", lambda title, message: False)
    assert actions.test_reminder("windows")["sent"] is False


def test_set_reminder_times_reconciles_when_enabled(monkeypatch):
    state.set_reminder_times(["08:00"])
    calls = []
    monkeypatch.setattr(actions.scheduler, "reminders_registered", lambda times: True)
    monkeypatch.setattr(
        actions.scheduler,
        "register_reminders",
        lambda times, previous=None: calls.append((times, previous)),
    )
    actions.set_reminder_times(["09:00"])
    assert calls == [(["09:00"], ["08:00"])]


def test_set_reminder_scheduler_enables_tasks(monkeypatch):
    state.set_reminder_times(["08:00", "12:00"])
    calls = []
    monkeypatch.setattr(actions.scheduler, "register_reminders", lambda times: calls.append(times))
    monkeypatch.setattr(actions.scheduler, "reminder_state", lambda times: "active")
    assert actions.set_reminder_scheduler(True) == {"scheduler_state": "active"}
    assert calls == [["08:00", "12:00"]]


def test_set_reminder_scheduler_disables_tasks(monkeypatch):
    state.set_reminder_times(["08:00"])
    calls = []
    monkeypatch.setattr(actions.scheduler, "remove_reminders", lambda times: calls.append(times))
    monkeypatch.setattr(actions.scheduler, "reminder_state", lambda times: "missing")
    assert actions.set_reminder_scheduler(False) == {"scheduler_state": "missing"}
    assert calls == [["08:00"]]


def test_submit_manual_rejects_missing_fields():
    with pytest.raises(ValueError):
        actions.submit_manual({"activity_log": "", "lesson_learned": "Pelajaran"})
