"""Tests for internship period enumeration."""

from app.models.attendance import current_period, internship_periods
from tests.support import build_account


def test_six_months():
    periods = internship_periods(build_account())
    assert len(periods) == 6
    assert periods[0]["start_date"] == "2026-08-10"
    assert periods[0]["end_date"] == "2026-09-09"
    assert periods[0]["month_number"] == 1
    assert periods[3]["start_date"] == "2026-11-10"
    assert periods[-1]["end_date"] == "2027-02-09"
    assert periods[-1]["month_number"] == 6


def test_clamps_last_period_to_end_date():
    account = build_account(internship_end_date="2026-10-20T23:59:59+07:00")
    periods = internship_periods(account)
    assert periods[-1]["end_date"] == "2026-10-20"


def test_handles_year_rollover():
    account = build_account(
        internship_start_date="2026-12-15T00:00:00+07:00",
        internship_end_date="2027-02-20T00:00:00+07:00",
    )
    periods = internship_periods(account)
    assert [period["start_date"] for period in periods] == [
        "2026-12-15",
        "2027-01-15",
        "2027-02-15",
    ]


def test_handles_short_month():
    account = build_account(
        internship_start_date="2027-01-31T00:00:00+07:00",
        internship_end_date="2027-04-30T00:00:00+07:00",
    )
    periods = internship_periods(account)
    assert periods[0]["end_date"] == "2027-02-27"


def test_empty_without_window():
    assert internship_periods(build_account(internship_start_date=None)) == []


def test_current_period_returns_containing_period():
    account = build_account()
    assert current_period(account, "2026-11-15")["start_date"] == "2026-11-10"
    assert current_period(account, "2026-08-10")["start_date"] == "2026-08-10"
    assert current_period(account, "2027-02-09")["start_date"] == "2027-01-10"


def test_current_period_returns_next_when_before_start():
    account = build_account()
    assert current_period(account, "2026-07-01")["start_date"] == "2026-08-10"


def test_current_period_returns_none_after_end():
    account = build_account()
    assert current_period(account, "2027-06-01") is None
