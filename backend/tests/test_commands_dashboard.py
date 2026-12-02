"""Tests for the Ringkasan dashboard payload."""

from datetime import date as Date

import app.commands as commands
from app.models.attendance import Attendance, DailyLog
from app.utils.time import date_str
from tests.support import FakeAttendanceService, build_account


def _service(logs, attendances):
    return FakeAttendanceService(logs=logs, attendances=attendances)


def test_dashboard_summary_counts_states(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    rows = [
        {"date": date_str(0), "state": "present"},
        {"date": date_str(1), "state": "leave"},
        {"date": date_str(2), "state": "absent"},
        {"date": date_str(3), "state": "off_day"},
    ]
    period = {
        "start_date": date_str(3),
        "end_date": date_str(0),
        "month_number": 4,
    }
    summary = commands._dashboard_summary(rows, period)
    assert summary["present_days"] == 1
    assert summary["leave_days"] == 1
    assert summary["absent_days"] == 1
    assert summary["total_days"] == 3
    assert summary["off_days"] == 1
    assert summary["month_number"] == 4


def test_dashboard_today_uses_created_at_not_clock_in(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    today = date_str(0)
    logged = DailyLog({"id": 1, "date": today, "state": "SUBMITTED"})
    record = Attendance(
        {
            "id": 2,
            "date": today,
            "status": "PRESENT",
            "approval_status": "SUBMITTED",
            "created_at": "2026-12-01T15:26:48.756201+07:00",
        }
    )
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    svc = _service({today: logged}, {today: record})
    assert commands.cmd_dashboard(svc, as_json=True) == 0

    today_payload = captured[0]["today"]
    assert today_payload["state"] == "present"
    assert today_payload["created_at"] == "2026-12-01T15:26:48.756201+07:00"
    assert today_payload["can_absen"] is False


def test_dashboard_today_off_day_blocks_absen(monkeypatch, no_holiday):
    day_names = [
        "MONDAY",
        "TUESDAY",
        "WEDNESDAY",
        "THURSDAY",
        "FRIDAY",
        "SATURDAY",
        "SUNDAY",
    ]
    today_name = day_names[Date.fromisoformat(date_str(0)).weekday()]
    account = build_account(off_days=[today_name])
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    svc = FakeAttendanceService(account=account)
    assert commands.cmd_dashboard(svc, as_json=True) == 0

    today_payload = captured[0]["today"]
    assert today_payload["state"] == "off_day"
    assert today_payload["skip_reason"] == "Hari ini libur"
    assert today_payload["can_absen"] is False


def test_dashboard_today_unsubmitted_workday_can_absen(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_dashboard(_service({}, {}), as_json=True) == 0

    today_payload = captured[0]["today"]
    assert today_payload["state"] == "not_yet"
    assert today_payload["skip_reason"] is None
    assert today_payload["can_absen"] is True


def test_dashboard_pending_counts_submitted_only(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(4)
    days = [date_str(index) for index in range(5)]
    attendances = {
        days[0]: Attendance(
            {"id": 1, "date": days[0], "status": "PRESENT", "approval_status": "SUBMITTED"}
        ),
        days[1]: Attendance(
            {"id": 2, "date": days[1], "status": "PRESENT", "approval_status": "SUBMITTED"}
        ),
        days[2]: Attendance(
            {"id": 3, "date": days[2], "status": "PRESENT", "approval_status": "APPROVED"}
        ),
    }
    logs = {day: DailyLog({"id": index, "date": day}) for index, day in enumerate(days[:3])}
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_dashboard(_service(logs, attendances), as_json=True) == 0

    pending = captured[0]["pending"]
    assert pending["count"] == 2
    assert pending["earliest_date"] == days[1]


def test_dashboard_recent_is_newest_first(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(4)
    days = [date_str(index) for index in range(8)]
    logs = {day: DailyLog({"id": index, "date": day}) for index, day in enumerate(days)}
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_dashboard(_service(logs, {}), as_json=True) == 0

    recent = captured[0]["recent"]
    assert len(recent) == 5
    assert recent[0]["date"] == days[0]
    assert recent[-1]["date"] == days[4]


def test_dashboard_readiness_reports_missing_telegram(monkeypatch):
    monkeypatch.setattr(commands, "get_username", lambda: "user")
    monkeypatch.setattr(commands, "get_password", lambda: "sandi")
    monkeypatch.setattr(commands.settings, "activity_log", "aktivitas")
    monkeypatch.setattr(commands.settings, "lesson_learned", "pelajaran")
    monkeypatch.setattr(commands.settings, "obstacles", "kendala")
    monkeypatch.setattr(commands.settings, "reminder_times", "16:00")
    monkeypatch.setattr(commands.settings, "telegram_bot_token", "")
    monkeypatch.setattr(commands.settings, "telegram_chat_id", "")

    issues = commands.readiness_issues()
    assert [issue["key"] for issue in issues] == ["telegram"]


def test_dashboard_readiness_empty_when_complete(monkeypatch):
    monkeypatch.setattr(commands, "get_username", lambda: "user")
    monkeypatch.setattr(commands, "get_password", lambda: "sandi")
    monkeypatch.setattr(commands.settings, "activity_log", "aktivitas")
    monkeypatch.setattr(commands.settings, "lesson_learned", "pelajaran")
    monkeypatch.setattr(commands.settings, "obstacles", "kendala")
    monkeypatch.setattr(commands.settings, "reminder_times", "16:00")
    monkeypatch.setattr(commands.settings, "telegram_bot_token", "token")
    monkeypatch.setattr(commands.settings, "telegram_chat_id", "chat")

    assert commands.readiness_issues() == []


def test_dashboard_includes_clock_in_time(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    monkeypatch.setattr(commands.settings, "clock_in_time", "16:00")
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_dashboard(_service({}, {}), as_json=True) == 0
    assert captured[0]["clock_in_time"] == "16:00"


def test_dashboard_includes_scheduler_state(monkeypatch, freeze_weekday, no_holiday):
    freeze_weekday(2)
    monkeypatch.setattr(commands.scheduler, "scheduler_state", lambda: "active")
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_dashboard(_service({}, {}), as_json=True) == 0
    assert captured[0]["scheduler_state"] == "active"


def test_dashboard_fails_without_period(monkeypatch):
    account = build_account(internship_start_date=None)
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    svc = FakeAttendanceService(account=account)
    assert commands.cmd_dashboard(svc, as_json=True) == 1
    assert captured == []
