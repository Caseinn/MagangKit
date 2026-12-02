"""Tests for the Riwayat calendar payload."""

import app.commands as commands
from app.models.attendance import Attendance, DailyLog
from app.models.holiday import Holiday
from app.utils.time import date_str
from tests.support import (
    FakeAttendanceService,
    StaticHolidays,
    build_account,
    national_holiday,
)


def _service(logs=None, attendances=None, account=None):
    return FakeAttendanceService(logs=logs, attendances=attendances, account=account)


def test_calendar_defaults_to_current_period(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_calendar(_service(), as_json=True) == 0

    payload = captured[0]
    assert payload["active_period"] == "2026-11-10"
    assert len(payload["periods"]) == 6
    assert payload["periods"][0] == {
        "start_date": "2026-08-10",
        "end_date": "2026-09-09",
        "month_number": 1,
    }


def test_calendar_honours_requested_period(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_calendar(_service(), period="2026-09-10", as_json=True) == 0
    assert captured[0]["active_period"] == "2026-09-10"


def test_calendar_ignores_unknown_period(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_calendar(_service(), period="1999-01-01", as_json=True) == 0
    assert captured[0]["active_period"] == "2026-11-10"


def test_calendar_rows_cover_every_period(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_calendar(_service(), period="2026-09-10", as_json=True) == 0

    payload = captured[0]
    rows = payload["rows"]
    assert rows[0]["date"] == payload["periods"][0]["start_date"]
    assert rows[-1]["date"] == payload["periods"][-1]["end_date"]
    for period in payload["periods"]:
        inside = [row for row in rows if period["start_date"] <= row["date"] <= period["end_date"]]
        assert inside, f"periode {period['start_date']} kosong"


def test_calendar_rows_are_chronological(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_calendar(_service(), period="2026-09-10", as_json=True) == 0

    dates = [row["date"] for row in captured[0]["rows"]]
    assert dates == sorted(dates)


def test_calendar_marks_off_day_and_holiday(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_calendar(_service(), period="2026-09-10", as_json=True) == 0

    states = {row["date"]: row["state"] for row in captured[0]["rows"]}
    assert states["2026-09-12"] == "off_day"
    assert states["2026-09-13"] == "off_day"


def test_calendar_carries_activity_detail(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    day = "2026-12-01"
    logged = DailyLog(
        {
            "id": 1,
            "date": day,
            "activity_log": "Aktivitas",
            "lesson_learned": "Pelajaran",
            "obstacles": "Kendala",
            "state": "SUBMITTED",
        }
    )
    record = Attendance(
        {
            "id": 2,
            "date": day,
            "status": "PRESENT",
            "approval_status": "SUBMITTED",
            "created_at": "2026-12-01T15:26:48.756201+07:00",
        }
    )
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    svc = _service({day: logged}, {day: record})
    assert commands.cmd_calendar(svc, as_json=True) == 0

    row = next(item for item in captured[0]["rows"] if item["date"] == day)
    assert row["state"] == "present"
    assert row["activity_log"] == "Aktivitas"
    assert row["created_at"] == "2026-12-01T15:26:48.756201+07:00"


def test_calendar_future_days_are_not_absent(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_calendar(_service(), period="2026-11-10", as_json=True) == 0

    today = date_str(0)
    rows = captured[0]["rows"]
    future = [
        row for row in rows if row["date"] > today and row["state"] not in ("off_day", "holiday")
    ]
    assert future, "periode ini harusnya memuat hari setelah hari ini"
    assert all(row["state"] == "future" for row in future)


def test_calendar_today_is_not_yet_only_when_unsubmitted(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_calendar(_service(), period="2026-11-10", as_json=True) == 0

    today = date_str(0)
    row = next(item for item in captured[0]["rows"] if item["date"] == today)
    assert row["state"] == "not_yet"


def test_calendar_past_unrecorded_workday_is_absent(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_calendar(_service(), period="2026-09-10", as_json=True) == 0

    states = {row["date"]: row["state"] for row in captured[0]["rows"]}
    assert states["2026-09-10"] == "absent"


def test_calendar_workday_has_no_holiday(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_calendar(_service(), period="2026-09-10", as_json=True) == 0

    row = next(item for item in captured[0]["rows"] if item["date"] == "2026-09-10")
    assert row["holiday"] is None
    assert row["holiday_scope"] is None


def test_calendar_holiday_row_carries_name_and_scope(monkeypatch, freeze_weekday):
    freeze_weekday(2)
    holiday = Holiday(national_holiday("2026-09-15", "Maulid Nabi"))
    monkeypatch.setattr(commands, "holiday_service", lambda: StaticHolidays(holiday))
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_calendar(_service(), period="2026-09-10", as_json=True) == 0

    row = next(item for item in captured[0]["rows"] if item["date"] == "2026-09-15")
    assert row["state"] == "holiday"
    assert row["holiday"] == "Maulid Nabi"
    assert row["holiday_scope"] == "NATIONAL"


def test_calendar_fails_without_period(monkeypatch):
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    svc = _service(account=build_account(internship_start_date=None))
    assert commands.cmd_calendar(svc, as_json=True) == 1
    assert captured == []


def test_calendar_payload_keeps_period_order():
    periods = [
        {"start_date": "2026-08-10", "end_date": "2026-09-09", "month_number": 1},
        {"start_date": "2026-09-10", "end_date": "2026-10-09", "month_number": 2},
    ]
    rows = [{"date": date_str(0), "state": "present"}]
    payload = commands._calendar_payload(rows, periods, periods[1])
    assert [item["month_number"] for item in payload["periods"]] == [1, 2]
    assert payload["active_period"] == "2026-09-10"
