"""Tests for time helpers."""

import re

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


def test_date_str_format():
    assert re.match(r"\d{4}-\d{2}-\d{2}", date_str(3))


def test_date_str_zero_is_today():
    assert date_str(0) == today_str()
