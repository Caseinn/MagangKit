"""Tests for the holiday calendar."""

from app.api.client import ApiError
from app.commands import find_holiday
from app.models.holiday import Holiday, HolidayService
from tests.support import national_holiday, provincial_holiday


def test_holiday_parsing():
    holiday = Holiday(national_holiday("2026-08-17"))
    assert holiday.date == "2026-08-17"
    assert holiday.is_national is True


def test_holiday_missing_optional_fields():
    holiday = Holiday({"date": "2026-12-25"})
    assert holiday.name == ""
    assert holiday.is_national is False


def test_provincial_holiday_matches_own_province_only():
    holiday = Holiday(provincial_holiday("2026-08-24", province_code="96"))
    assert holiday.applies_to("96") is True
    assert holiday.applies_to("31") is False


def test_national_holiday_applies_everywhere():
    holiday = Holiday(national_holiday("2026-08-17"))
    assert holiday.applies_to("31") is True
    assert holiday.applies_to("") is True


def test_service_requests_full_page():
    svc = HolidayService()
    calls = []

    class CountingApiClient:
        def get(self, path, params=None):
            calls.append(params)
            return {"data": [national_holiday("2026-08-17")], "total": 1}

    svc._client = CountingApiClient()
    assert svc.find("2026-08-17") is not None
    assert calls[0]["limit"] == 200


def test_service_caches_one_request():
    svc = HolidayService()
    calls = []

    class CountingApiClient:
        def get(self, path, params=None):
            calls.append(path)
            return {"data": [national_holiday("2026-08-17")], "total": 1}

    svc._client = CountingApiClient()
    assert svc.find("2026-08-17") is not None
    assert svc.find("2026-08-18") is None
    assert calls == ["/holidays"]


def test_lookup_fails_open(capsys):
    class BrokenService:
        def find(self, date, province_code=""):
            raise ApiError(500, "server libur mati")

    assert find_holiday(BrokenService(), "2026-08-17") is None
    assert "[WARN]" in capsys.readouterr().out
