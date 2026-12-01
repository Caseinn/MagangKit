"""Tests for the skip rules."""

import app.commands as commands
from app.commands import skip_reason
from app.models.holiday import Holiday
from app.utils.time import date_str
from tests.support import build_account, national_holiday


def test_skip_reason_off_day(freeze_weekday):
    freeze_weekday(5)
    assert skip_reason(build_account()) == "Hari ini libur"


def test_skip_reason_national_holiday(monkeypatch):
    monkeypatch.setattr(
        commands,
        "holiday_service",
        lambda: _HolidayOn(Holiday(national_holiday(date_str(0), "Maulid Nabi"))),
    )
    assert "Maulid Nabi" in skip_reason(build_account(off_days=[]))


def test_skip_reason_workday(freeze_weekday, no_holiday):
    freeze_weekday(2)
    assert skip_reason(build_account()) is None


class _HolidayOn:
    def __init__(self, holiday):
        self.holiday = holiday

    def find(self, date, province_code=""):
        return self.holiday
