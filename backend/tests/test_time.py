"""Tests for time helpers."""

import re
from datetime import datetime

from app.utils.time import date_str, today_str


def test_parse_time_valid():
    from app.utils.time import parse_time

    assert parse_time("16:00") == (16, 0)
    assert parse_time(" 07:05 ") == (7, 5)


def test_parse_time_invalid():
    from app.utils.time import parse_time

    assert parse_time("25:00") is None
    assert parse_time("16:60") is None
    assert parse_time("abc") is None
    assert parse_time("1600") is None


def test_minutes_until_returns_negative_after_time(monkeypatch):
    import app.utils.time as timemod

    monkeypatch.setattr(timemod, "now_wib", lambda: _at(8, 0))
    assert timemod.minutes_until("07:00") == -60


def test_minutes_until_returns_positive_before_time(monkeypatch):
    import app.utils.time as timemod

    monkeypatch.setattr(timemod, "now_wib", lambda: _at(8, 0))
    assert timemod.minutes_until("09:30") == 90


def _at(hour, minute):
    from app.utils.time import WIB

    return datetime(2026, 12, 1, hour, minute, tzinfo=WIB)


def test_date_str_format():
    assert re.match(r"\d{4}-\d{2}-\d{2}", date_str(3))


def test_date_str_zero_is_today():
    assert date_str(0) == today_str()
