"""Tests for attendance and daily-log models."""

from app.models.attendance import Attendance, AttendanceService, DailyLog
from tests.support import build_account


def test_daily_log_parsing():
    entry = DailyLog(
        {
            "id": 1,
            "date": "2026-09-21",
            "clock_in": "16:00",
            "activity_log": "Magang hari ini",
            "lesson_learned": "Belajar hal baru",
            "obstacles": "Tidak ada",
            "state": "SUBMITTED",
        }
    )
    assert entry.id == 1
    assert entry.date == "2026-09-21"
    assert entry.clock_in == "16:00"
    assert entry.state == "SUBMITTED"


def test_daily_log_missing_optional_fields():
    entry = DailyLog({"id": 2, "date": "2026-09-21"})
    assert entry.clock_in is None
    assert entry.activity_log is None
    assert entry.state is None


def test_attendance_present_and_approved():
    record = Attendance(
        {"id": 1, "date": "2026-11-30", "status": "PRESENT", "approval_status": "APPROVED"}
    )
    assert record.is_present is True
    assert record.is_leave is False
    assert record.is_approved is True


def test_attendance_leave_carries_reason():
    record = Attendance(
        {
            "id": 2,
            "date": "2026-11-20",
            "status": "ON_LEAVE",
            "approval_status": "APPROVED",
            "leave_reason": "Menghadiri acara keluarga",
        }
    )
    assert record.is_present is False
    assert record.is_leave is True
    assert record.leave_reason == "Menghadiri acara keluarga"


def test_attendance_missing_optional_fields():
    record = Attendance({"id": 3, "date": "2026-11-21"})
    assert record.status == ""
    assert record.is_approved is False


def test_attendance_payload_uses_account_location():
    account = build_account()
    texts = {"activity_log": "a", "lesson_learned": "b", "obstacles": "c"}
    payload = AttendanceService.attendance_payload("2026-09-21", account, texts)
    assert payload["latitude"] == "-6.2253422"
    assert payload["longitude"] == "106.8175149"
    assert payload["location"] == "KOTA ADM. JAKARTA SELATAN"
    assert payload["activity_log"] == "a"
    assert set(payload) == {
        "date",
        "status",
        "latitude",
        "longitude",
        "location",
        "activity_log",
        "lesson_learned",
        "obstacles",
    }


def test_list_logs_sends_one_range_request():
    svc = AttendanceService()
    calls = []

    class RangeApiClient:
        def get(self, path, params=None):
            calls.append((path, params))
            return {"data": [{"id": 9, "date": "2026-11-30"}]}

    svc._client = RangeApiClient()
    logs = svc.list_logs("2026-11-01", "2026-11-30")
    assert len(logs) == 1
    assert calls[0][1]["start_date"] == "2026-11-01"
    assert calls[0][1]["end_date"] == "2026-11-30"


def test_get_log_matches_requested_date():
    svc = AttendanceService()

    class RangeApiClient:
        def get(self, path, params=None):
            return {
                "data": [
                    {"id": 9, "date": "2026-09-21"},
                    {"id": 8, "date": "2026-09-20"},
                ]
            }

    svc._client = RangeApiClient()
    assert svc.get_log("2026-09-20").id == 8
    assert svc.get_log("2026-09-19") is None


def test_get_log_scopes_request_to_one_day():
    svc = AttendanceService()
    calls = []

    class RangeApiClient:
        def get(self, path, params=None):
            calls.append(params)
            return {"data": []}

    svc._client = RangeApiClient()
    assert svc.get_log("2026-09-20") is None
    assert calls[0]["start_date"] == "2026-09-20"
    assert calls[0]["end_date"] == "2026-09-20"


def test_list_attendances_parses_records():
    svc = AttendanceService()

    class RangeApiClient:
        def get(self, path, params=None):
            assert path == "/attendances"
            return {
                "data": [
                    {
                        "id": 1,
                        "date": "2026-11-20",
                        "status": "ON_LEAVE",
                        "approval_status": "APPROVED",
                    },
                    {
                        "id": 2,
                        "date": "2026-11-19",
                        "status": "PRESENT",
                        "approval_status": "SUBMITTED",
                    },
                ]
            }

    svc._client = RangeApiClient()
    records = svc.list_attendances("2026-11-01", "2026-11-30")
    assert records[0].is_leave is True
    assert records[1].is_present is True
