"""Tests for status and history output."""

import app.commands as commands
from app.models.attendance import Attendance, DailyLog
from app.utils.time import date_str
from tests.support import FakeAttendanceService


def test_status_single_day_detailed(capsys):
    entry = DailyLog(
        {
            "id": 1,
            "date": date_str(0),
            "clock_in": "16:00",
            "activity_log": "Magang",
            "lesson_learned": "Belajar",
            "obstacles": "Tidak ada",
            "state": "SUBMITTED",
        }
    )
    assert commands.cmd_status(FakeAttendanceService(logs={date_str(0): entry})) == 0
    out = capsys.readouterr().out
    assert "Pelajaran:  Belajar" in out
    assert "Menunggu" in out


def test_status_single_day_missing(freeze_weekday, no_holiday, capsys):
    freeze_weekday(2)
    assert commands.cmd_status(FakeAttendanceService()) == 0
    assert "Belum ada absen" in capsys.readouterr().out


def test_status_empty_fields_explained(capsys):
    entry = DailyLog({"id": 1, "date": date_str(0)})
    assert commands.cmd_status(FakeAttendanceService(logs={date_str(0): entry})) == 0
    assert "tidak tercatat" in capsys.readouterr().out


def test_status_history_marks_leave(freeze_weekday, no_holiday, capsys):
    freeze_weekday(2)
    leave_day = date_str(1)
    svc = FakeAttendanceService(
        logs={date_str(0): DailyLog({"id": 1, "date": date_str(0), "state": "APPROVED"})},
        attendances={
            leave_day: Attendance(
                {"id": 2, "date": leave_day, "status": "ON_LEAVE", "approval_status": "APPROVED"}
            )
        },
    )
    assert commands.cmd_status(svc, days=2) == 0
    out = capsys.readouterr().out
    assert f"[OK] {date_str(0)}  Hadir (Disetujui)" in out
    assert f"[OK] {leave_day}  Izin" in out


def test_history_join_keeps_leave_distinct_from_absent(freeze_weekday, no_holiday, monkeypatch):
    freeze_weekday(2)
    rows = []
    monkeypatch.setattr(commands, "_print_json", rows.append)
    svc = FakeAttendanceService(
        attendances={
            date_str(1): Attendance(
                {"id": 2, "date": date_str(1), "status": "ON_LEAVE", "approval_status": "APPROVED"}
            )
        }
    )
    assert commands.cmd_history(svc, days=3, as_json=True) == 0
    states = {row["date"]: row["state"] for row in rows[0]}
    assert states[date_str(1)] == "leave"


def test_history_marks_present_day(freeze_weekday, no_holiday, monkeypatch):
    freeze_weekday(2)
    rows = []
    monkeypatch.setattr(commands, "_print_json", rows.append)
    svc = FakeAttendanceService(logs={date_str(0): DailyLog({"id": 1, "date": date_str(0)})})
    assert commands.cmd_history(svc, days=1, as_json=True) == 0
    assert rows[0][0]["state"] == "present"


def test_history_marks_hardcoded_off_day(freeze_weekday, no_holiday, monkeypatch):
    freeze_weekday(0)
    rows = []
    monkeypatch.setattr(commands, "_print_json", rows.append)
    assert commands.cmd_history(FakeAttendanceService(), days=7, as_json=True) == 0
    states = [row["state"] for row in rows[0]]
    assert "off_day" in states
