"""Tests for the absen and remind commands."""

import app.commands as commands
from app.models.attendance import DailyLog
from app.utils.time import date_str
from tests.support import FakeAttendanceService, build_account


def _stub_svc(**kwargs):
    return FakeAttendanceService(**kwargs)


def test_absen_skips_on_off_day(fill_env, freeze_weekday, capsys):
    fill_env()
    freeze_weekday(5)

    class StubService:
        def me(self):
            return build_account()

        def clock_in(self, *args):
            raise AssertionError("tidak boleh absen pada hari libur")

    assert commands.cmd_absen(StubService()) == 0
    assert "[SKIP]" in capsys.readouterr().out


def test_absen_proceeds_on_workday(fill_env, freeze_weekday, no_holiday, monkeypatch):
    fill_env()
    freeze_weekday(2)
    monkeypatch.setattr(commands.settings, "telegram_bot_token", "")
    sent = []

    class StubService:
        def me(self):
            return build_account()

        def get_log(self, date):
            return None

        def clock_in(self, date, account, texts):
            sent.append((date, texts))
            return {"ok": True}

    assert commands.cmd_absen(StubService()) == 0
    assert sent[0][0] == date_str(0)
    assert sent[0][1]["activity_log"] == "aktivitas"


def test_absen_skips_when_already_absent(fill_env, freeze_weekday, no_holiday, monkeypatch):
    fill_env()
    freeze_weekday(2)
    sent = []
    monkeypatch.setattr(commands, "log_notify", sent.append)

    class StubService:
        def me(self):
            return build_account()

        def get_log(self, date):
            return DailyLog({"id": 1, "date": date})

        def clock_in(self, *args):
            raise AssertionError("tidak boleh kirim absen ulang")

    assert commands.cmd_absen(StubService()) == 0
    assert sent == ["[OK] Sudah absen hari ini."]


def test_absen_fails_without_env(monkeypatch, capsys):
    for key in ("siapkerja_username", "siapkerja_password", "activity_log"):
        monkeypatch.setattr(commands.settings, key, "")
    monkeypatch.setattr(commands, "notify", lambda text: None)
    assert commands.cmd_absen(_stub_svc()) == 1
    assert "[FAIL]" in capsys.readouterr().out


def test_remind_skips_when_already_absent(freeze_weekday, no_holiday, monkeypatch, capsys):
    freeze_weekday(2)
    sent = []
    monkeypatch.setattr(commands, "log_notify", sent.append)
    svc = _stub_svc(logs={date_str(0): DailyLog({"id": 1, "date": date_str(0)})})
    assert commands.cmd_remind(svc) == 0
    assert sent == []
    assert "Sudah absen" in capsys.readouterr().out


def test_remind_notifies_when_missing(freeze_weekday, no_holiday, monkeypatch):
    freeze_weekday(2)
    sent = []
    monkeypatch.setattr(commands, "log_notify", sent.append)
    assert commands.cmd_remind(_stub_svc()) == 0
    assert "[REMIND]" in sent[0]
    assert date_str(0) in sent[0]


def test_remind_skips_on_weekend(freeze_weekday, monkeypatch, capsys):
    freeze_weekday(5)
    sent = []
    monkeypatch.setattr(commands, "log_notify", sent.append)
    assert commands.cmd_remind(_stub_svc()) == 0
    assert sent == []
    assert "[SKIP]" in capsys.readouterr().out
