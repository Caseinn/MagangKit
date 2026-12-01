"""Builders and stubs shared by the test modules."""

from datetime import date, timedelta

from app.models.attendance import Account
from app.utils.time import now_wib


def build_account(**overrides) -> Account:
    """Build an Account from a realistic `/users/me` payload."""
    data = {
        "id": "8bee3d0a-1849-40da-ae9c-4eca1ed5920e",
        "name": "Dito Rifki Irawan",
        "email": "dito@example.com",
        "photo_url": "https://example.com/p.png",
        "job_role": "Junior IT Intern",
        "mentor_name": "Nanda Irfan Lauzan",
        "mentor_email": "mentor@example.com",
        "internship_company": "PT. Bank Syariah Indonesia.tbk",
        "internship_company_address": "Gedung The Tower",
        "internship_batch_id": "5c95c2f8-bf01-42df-8181-9616392249bc",
        "internship_batch_name": "1",
        "off_days": ["SATURDAY", "SUNDAY"],
        "internship_start_date": "2026-08-10T00:00:00+07:00",
        "internship_end_date": "2027-02-09T23:59:59+07:00",
        "internship_location_latitude": -6.2253422,
        "internship_location_longitude": 106.8175149,
        "internship_location_province_code": "31",
        "internship_location_province_name": "DKI JAKARTA",
        "internship_location_regency_name": "KOTA ADM. JAKARTA SELATAN",
        "participant_status": {"active_internship": True},
    }
    data.update(overrides)
    return Account(data)


def at_weekday(target_index: int):
    """Return a datetime whose `weekday()` equals the target index."""
    today = now_wib()
    return today + timedelta(days=target_index - today.weekday())


def find_weekday(target_index: int) -> str:
    """Return the date of the next day that falls on the target weekday."""
    today = date.today()
    return (today + timedelta(days=target_index - today.weekday())).isoformat()


def national_holiday(day, name="Proklamasi Kemerdekaan") -> dict:
    """Return a national holiday payload."""
    return {
        "id": 1,
        "date": day,
        "name": name,
        "type": "NATIONAL",
        "scope": "NATIONAL",
        "province_code": None,
    }


def provincial_holiday(day, name="Cuti Bersama", province_code="96") -> dict:
    """Return a provincial holiday payload."""
    return {
        "id": 2,
        "date": day,
        "name": name,
        "type": "REGIONAL",
        "scope": "PROVINCE",
        "province_code": province_code,
    }


class StaticHolidays:
    """Holiday service that always returns the same holiday, or none."""

    def __init__(self, holiday=None):
        """Store the holiday this service always returns.

        Args:
            holiday: The holiday to return, or None for a workday.
        """
        self.holiday = holiday

    def find(self, day, province_code=""):
        """Return the stored holiday."""
        return self.holiday

    def list_holidays(self):
        """Return the stored holiday as a list."""
        return [self.holiday] if self.holiday else []


class FakeAttendanceService:
    """Attendance service backed by dicts, with no network."""

    def __init__(self, logs=None, attendances=None, account=None):
        """Initialize with optional logs, attendance records, and account."""
        self.logs = logs or {}
        self.attendances = attendances or {}
        self.account = account or build_account()

    def me(self):
        """Return the stubbed account."""
        return self.account

    def get_log(self, day):
        """Return the log for a date, if stubbed."""
        return self.logs.get(day)

    def list_logs(self, start, end):
        """Return stubbed logs inside a range."""
        return [entry for day, entry in self.logs.items() if start <= day <= end]

    def list_attendances(self, start, end):
        """Return stubbed attendance records inside a range."""
        return [record for day, record in self.attendances.items() if start <= day <= end]
