"""Tests for the account profile and workday rules."""

import pytest

import app.commands as commands
from app.commands import _day_index, _is_off_day_name, is_off_day
from tests.support import at_weekday, build_account, find_weekday


def test_day_index_accepts_english():
    assert _day_index("SATURDAY") == 5
    assert _day_index("sunday") == 6
    assert _day_index("Monday") == 0


def test_day_index_accepts_indonesian():
    assert _day_index("Sabtu") == 5
    assert _day_index("MINGGU") == 6
    assert _day_index("senin") == 0


def test_day_index_rejects_unknown():
    assert _day_index("Saptu") is None
    assert _day_index("") is None


def test_account_parsing():
    account = build_account()
    assert account.id == "11111111-1111-4111-8111-111111111111"
    assert account.name == "Rani Putri"
    assert account.off_days == ["SATURDAY", "SUNDAY"]
    assert account.start_date == "2026-08-10"
    assert account.end_date == "2027-02-09"
    assert account.latitude == "-6.2"
    assert account.longitude == "106.8"
    assert account.province_code == "31"
    assert account.active is True


def test_account_coordinates_are_numbers():
    assert build_account().coordinates() == (-6.2, 106.8)


def test_account_coordinates_reject_missing_location():
    account = build_account(internship_location_latitude=None)
    with pytest.raises(ValueError, match="Koordinat lokasi magang"):
        account.coordinates()


def test_account_location_label_prefers_regency():
    assert build_account().location_label == "KOTA CONTOH"


def test_account_location_label_falls_back_to_company():
    account = build_account(
        internship_location_regency_name=None,
        internship_location_province_name=None,
    )
    assert account.location_label == "PT. Contoh Nusantara"


def test_is_off_day_uses_server_workweek(monkeypatch):
    account = build_account()
    monkeypatch.setattr(commands, "now_wib", lambda: at_weekday(5))
    assert is_off_day(account) is True
    monkeypatch.setattr(commands, "now_wib", lambda: at_weekday(0))
    assert is_off_day(account) is False


def test_is_off_day_accepts_indonesian_names(monkeypatch):
    account = build_account(off_days=["Sabtu", "Minggu"])
    monkeypatch.setattr(commands, "now_wib", lambda: at_weekday(6))
    assert is_off_day(account) is True


def test_is_off_day_respects_custom_workweek(monkeypatch):
    account = build_account(off_days=["FRIDAY"])
    monkeypatch.setattr(commands, "now_wib", lambda: at_weekday(4))
    assert is_off_day(account) is True
    monkeypatch.setattr(commands, "now_wib", lambda: at_weekday(5))
    assert is_off_day(account) is False


def test_off_day_name_helper():
    account = build_account()
    assert _is_off_day_name(find_weekday(5), account) is True
    assert _is_off_day_name(find_weekday(2), account) is False
