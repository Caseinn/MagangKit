"""Tests for manual submission text handling."""

import json

import pytest

import app.commands as commands
import main as cli


class StubService:
    """Service that records the texts passed to clock_in."""

    def __init__(self, existing_log=None):
        """Initialize with an optional already-recorded log."""
        self.sent = []
        self.existing_log = existing_log

    def me(self):
        """Return a plain account stand-in."""
        return commands.Account(
            {
                "id": "id",
                "off_days": ["SATURDAY", "SUNDAY"],
                "internship_start_date": "2026-08-10T00:00:00+07:00",
                "internship_end_date": "2027-02-09T23:59:59+07:00",
                "internship_location_latitude": -6.2,
                "internship_location_longitude": 106.8,
                "internship_location_province_code": "31",
            }
        )

    def get_log(self, day):
        """Return the pre-recorded log, if any."""
        return self.existing_log

    def clock_in(self, day, account, texts):
        """Record the submitted texts."""
        self.sent.append(texts)
        return {"ok": True}


@pytest.fixture
def no_settings(monkeypatch):
    """Keep settings out of the manual submission path."""
    monkeypatch.setattr(commands.settings, "activity_log", "dari env")
    monkeypatch.setattr(commands.settings, "lesson_learned", "dari env")
    monkeypatch.setattr(commands.settings, "obstacles", "dari env")


def test_manual_texts_override_settings(freeze_weekday, no_holiday, monkeypatch):
    freeze_weekday(2)
    monkeypatch.setattr(commands, "log_notify", lambda text: None)
    monkeypatch.setattr(commands.settings, "activity_log", "dari env")
    monkeypatch.setattr(commands.settings, "lesson_learned", "dari env")
    monkeypatch.setattr(commands.settings, "obstacles", "dari env")

    svc = StubService()
    texts = {
        "activity_log": "Aktivitas Manual",
        "lesson_learned": "Pelajaran Manual",
        "obstacles": "",
    }
    assert commands.cmd_absen(svc, texts=texts) == 0
    assert svc.sent[0] == {
        "activity_log": "Aktivitas Manual",
        "lesson_learned": "Pelajaran Manual",
        "obstacles": "",
    }


def test_manual_texts_allow_empty_obstacles(freeze_weekday, no_holiday, monkeypatch):
    freeze_weekday(2)
    monkeypatch.setattr(commands, "log_notify", lambda text: None)
    svc = StubService()
    texts = {"activity_log": "A", "lesson_learned": "P", "obstacles": ""}
    assert commands.cmd_absen(svc, texts=texts) == 0
    assert svc.sent[0]["obstacles"] == ""


def test_manual_texts_require_activity_and_lesson(freeze_weekday, no_holiday, capsys):
    freeze_weekday(2)
    svc = StubService()
    texts = {"activity_log": "   ", "lesson_learned": "", "obstacles": "Kendala"}
    assert commands.cmd_absen(svc, texts=texts) == 1
    assert svc.sent == []
    out = capsys.readouterr().out
    assert "Uraian aktivitas" in out
    assert "Pembelajaran" in out


def test_manual_submission_still_respects_off_day(freeze_weekday, capsys):
    freeze_weekday(5)
    svc = StubService()
    texts = {"activity_log": "A", "lesson_learned": "P", "obstacles": ""}
    assert commands.cmd_absen(svc, texts=texts) == 0
    assert svc.sent == []
    assert "[SKIP]" in capsys.readouterr().out


def test_manual_submission_refuses_duplicate(freeze_weekday, no_holiday, monkeypatch):
    freeze_weekday(2)
    sent = []
    monkeypatch.setattr(commands, "log_notify", sent.append)

    class Logged:
        pass

    svc = StubService(existing_log=Logged())
    texts = {"activity_log": "A", "lesson_learned": "P", "obstacles": ""}
    assert commands.cmd_absen(svc, texts=texts) == 0
    assert svc.sent == []
    assert sent == ["[OK] Sudah absen hari ini."]


def test_read_texts_parses_json_file(tmp_path):
    path = tmp_path / "texts.json"
    path.write_text(
        json.dumps(
            {
                "activity_log": "Aktivitas",
                "lesson_learned": "Pelajaran",
                "obstacles": "Kendala",
                "extra": 7,
            }
        ),
        encoding="utf-8",
    )
    texts = cli._read_texts(str(path))
    assert texts["activity_log"] == "Aktivitas"
    assert texts["extra"] == "7"


def test_read_texts_rejects_missing_file(tmp_path):
    with pytest.raises(ValueError):
        cli._read_texts(str(tmp_path / "absent.json"))


def test_read_texts_rejects_non_object(tmp_path):
    path = tmp_path / "texts.json"
    path.write_text(json.dumps(["bukan", "objek"]), encoding="utf-8")
    with pytest.raises(ValueError):
        cli._read_texts(str(path))
