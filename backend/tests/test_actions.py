"""Tests for the app JSON actions."""

import pytest

import app.actions as actions
import app.state as state


@pytest.fixture(autouse=True)
def temp_state(monkeypatch, tmp_path):
    """Point app state at a temporary file for every test."""
    monkeypatch.setattr(state, "STATE_FILE", tmp_path / "app-state.json")


@pytest.fixture(autouse=True)
def no_scheduler(monkeypatch):
    """Keep tests away from the real Windows task scheduler."""
    monkeypatch.setattr(actions.scheduler, "attendance_registered", lambda: False)
    monkeypatch.setattr(actions.scheduler, "scheduler_state", lambda registered=None: "missing")
    monkeypatch.setattr(actions.scheduler, "register_attendance", lambda value: None)
    monkeypatch.setattr(actions.scheduler, "remove_attendance", lambda: None)


def test_credential_payload_reports_stored_username(monkeypatch):
    monkeypatch.setattr(actions, "get_username", lambda: "peserta")
    assert actions.credential_payload() == {"configured": True, "username": "peserta"}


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


def test_dispatch_unknown_action():
    with pytest.raises(ValueError):
        actions.dispatch("nope", {})


def test_scheduler_status_reads_state(monkeypatch):
    monkeypatch.setattr(actions.scheduler, "scheduler_state", lambda: "active")
    assert actions.scheduler_status() == {"scheduler_state": "active"}
    assert actions.dispatch("scheduler-status", {}) == {"scheduler_state": "active"}


def test_run_absen_now_records_sent(monkeypatch):
    monkeypatch.setattr(actions, "AttendanceService", lambda: object())
    monkeypatch.setattr(actions, "cmd_absen", lambda svc, texts=None: 0)
    result = actions.run_absen_now()
    assert result["sent"] is True
    assert state.get_last_run()["status"] == "sent"


def test_submit_manual_rejects_missing_fields():
    with pytest.raises(ValueError):
        actions.submit_manual({"activity_log": "", "lesson_learned": "Pelajaran"})
