"""Attendance, account, and daily-log services for the Monev API.

The account profile is the source of truth for everything the portal already
knows: the workweek, the placement location, and the internship window. Nothing
derived from it is duplicated in local configuration.
"""

from datetime import date as Date
from datetime import timedelta

from app.api.client import ApiClient
from app.auth.sso import get_access_token
from app.utils.time import today_str

DEFAULT_LIMIT = 500


class DailyLog:
    """A single daily log entry."""

    def __init__(self, data: dict):
        """Initialize from API response JSON.

        Args:
            data: Log data from the API.
        """
        self.id: int = data["id"]
        self.date: str = data["date"]
        self.clock_in: str | None = data.get("clock_in")
        self.activity_log: str | None = data.get("activity_log")
        self.lesson_learned: str | None = data.get("lesson_learned")
        self.obstacles: str | None = data.get("obstacles")
        self.state: str | None = data.get("state")


class Attendance:
    """A single attendance record.

    Unlike a daily log, an attendance record also exists for leave days,
    where ``status`` is ``ON_LEAVE`` and ``leave_reason`` explains why.
    """

    def __init__(self, data: dict):
        """Initialize from API response JSON.

        Args:
            data: Attendance data from the API.
        """
        self.id: int = data["id"]
        self.date: str = data["date"]
        self.status: str = data.get("status") or ""
        self.approval_status: str = data.get("approval_status") or ""
        self.leave_reason: str | None = data.get("leave_reason")
        self.reviewed_at: str | None = data.get("reviewed_at")
        self.created_at: str | None = data.get("created_at")

    @property
    def is_present(self) -> bool:
        """Report whether the participant was recorded present.

        Returns:
            ``True`` when the attendance status is ``PRESENT``.
        """
        return self.status == "PRESENT"

    @property
    def is_leave(self) -> bool:
        """Report whether the day was recorded as approved leave.

        Returns:
            ``True`` when the attendance status is ``ON_LEAVE``.
        """
        return self.status == "ON_LEAVE"

    @property
    def is_approved(self) -> bool:
        """Report whether a mentor has approved the record.

        Returns:
            ``True`` when the approval status is ``APPROVED``.
        """
        return self.approval_status == "APPROVED"


class Account:
    """The authenticated participant's profile."""

    def __init__(self, data: dict):
        """Initialize from the ``/users/me`` payload.

        Args:
            data: Profile data from the API.
        """
        self.id: str = data["id"]
        self.name: str = data.get("name") or ""
        self.email: str = data.get("email") or ""
        self.photo_url: str = data.get("photo_url") or ""
        self.job_role: str = data.get("job_role") or ""
        self.mentor_name: str = data.get("mentor_name") or ""
        self.mentor_email: str = data.get("mentor_email") or ""
        self.company: str = data.get("internship_company") or ""
        self.company_address: str = data.get("internship_company_address") or ""
        self.batch_id: str = data.get("internship_batch_id") or ""
        self.batch_name: str = data.get("internship_batch_name") or ""
        self.off_days: list[str] = list(data.get("off_days") or [])
        self.start_date: str = (data.get("internship_start_date") or "")[:10]
        self.end_date: str = (data.get("internship_end_date") or "")[:10]
        self.latitude: str = str(data.get("internship_location_latitude") or "")
        self.longitude: str = str(data.get("internship_location_longitude") or "")
        self.province_code: str = data.get("internship_location_province_code") or ""
        self.province_name: str = data.get("internship_location_province_name") or ""
        self.regency_name: str = data.get("internship_location_regency_name") or ""
        self.active: bool = bool((data.get("participant_status") or {}).get("active_internship"))

    @property
    def location_label(self) -> str:
        """Return a human-readable placement location.

        Returns:
            The regency name, falling back to the province and then the company.
        """
        return self.regency_name or self.province_name or self.company

    def coordinates(self) -> tuple[float, float]:
        """Return the placement coordinates as numbers for the attendance payload.

        The profile endpoint returns the coordinates as strings, while the
        attendance endpoint rejects anything but numbers.

        Returns:
            Latitude and longitude as floats.

        Raises:
            ValueError: When the profile has no usable coordinates.
        """
        try:
            return float(self.latitude), float(self.longitude)
        except ValueError as exc:
            raise ValueError("Koordinat lokasi magang tidak tersedia") from exc


class AttendanceService:
    """Service for attendance and account operations."""

    def __init__(self, username: str = "", password: str = ""):
        """Initialize with no API client; the client is created on first use.

        Args:
            username: Explicit username for authentication. Empty uses the
                stored credential.
            password: Explicit password for authentication. Empty uses the
                stored credential.
        """
        self._client: ApiClient | None = None
        self._username = username
        self._password = password

    def login(self) -> None:
        """Authenticate and initialize the API client."""
        self._ensure_client()

    def _ensure_client(self) -> None:
        """Create the API client on first use, refreshing the token on 401."""
        if not self._client:
            self._client = ApiClient(
                get_access_token(self._username, self._password),
                refresh=lambda: get_access_token(self._username, self._password, force=True),
            )

    @staticmethod
    def attendance_payload(date: str, account: Account, texts: dict[str, str]) -> dict:
        """Build the attendance payload for a given date.

        Args:
            date: Date in ``YYYY-MM-DD`` format.
            account: Profile providing the placement coordinates.
            texts: Daily log text keyed by ``activity_log``, ``lesson_learned``,
                and ``obstacles``.

        Returns:
            Payload that ``clock_in`` sends to the API.
        """
        latitude, longitude = account.coordinates()
        return {
            "date": date,
            "status": "PRESENT",
            "latitude": latitude,
            "longitude": longitude,
            "location": account.location_label,
            "activity_log": texts["activity_log"],
            "lesson_learned": texts["lesson_learned"],
            "obstacles": texts["obstacles"],
        }

    def me(self) -> Account:
        """Fetch the authenticated participant's profile.

        Returns:
            The account profile.
        """
        self._ensure_client()
        return Account(self._client.get("/users/me")["data"])

    def clock_in(self, date: str, account: Account, texts: dict[str, str]) -> dict:
        """Submit attendance (PRESENT) for a given date.

        Args:
            date: Date in ``YYYY-MM-DD`` format.
            account: Profile providing the placement coordinates.
            texts: Daily log text.

        Returns:
            JSON response from the API.
        """
        self._ensure_client()
        return self._client.post(
            "/attendances/with-daily-log",
            self.attendance_payload(date, account, texts),
        )

    def list_logs(self, start: str, end: str, limit: int = DEFAULT_LIMIT) -> list[DailyLog]:
        """Fetch daily logs in an inclusive date range in a single request.

        Args:
            start: First date in ``YYYY-MM-DD`` format.
            end: Last date in ``YYYY-MM-DD`` format.
            limit: Maximum rows the API returns.

        Returns:
            Daily logs sorted newest first.
        """
        self._ensure_client()
        response = self._client.get(
            "/daily-logs",
            params={"start_date": start, "end_date": end, "limit": limit},
        )
        return [DailyLog(row) for row in response.get("data") or []]

    def get_log(self, date: str) -> DailyLog | None:
        """Fetch the daily log for a single date.

        The API only trusts an explicit date range, so the request is scoped
        to the requested day and the date field is matched exactly.

        Args:
            date: Date in ``YYYY-MM-DD`` format.

        Returns:
            The daily log, or None when that day has no log.
        """
        for entry in self.list_logs(date, date):
            if entry.date == date:
                return entry
        return None

    def list_attendances(
        self, start: str, end: str, limit: int = DEFAULT_LIMIT
    ) -> list[Attendance]:
        """Fetch attendance records in an inclusive date range.

        Args:
            start: First date in ``YYYY-MM-DD`` format.
            end: Last date in ``YYYY-MM-DD`` format.
            limit: Maximum rows the API returns.

        Returns:
            Attendance records sorted newest first.
        """
        self._ensure_client()
        response = self._client.get(
            "/attendances",
            params={"start_date": start, "end_date": end, "limit": limit},
        )
        return [Attendance(row) for row in response.get("data") or []]


def internship_periods(account: Account) -> list[dict]:
    """Enumerate the internship's monthly periods.

    Each period starts on the same day-of-month as the internship start and
    runs up to the day before the next one. The portal exposes no period list,
    so the periods are derived from the internship window.

    Args:
        account: Profile carrying the internship start and end dates.

    Returns:
        Periods with ``id`` (start date), ``start_date``, ``end_date``, and
        ``month_number``, in chronological order.
    """
    if not account.start_date or not account.end_date:
        return []

    start = Date.fromisoformat(account.start_date)
    end = Date.fromisoformat(account.end_date)
    periods: list[dict] = []
    month_number = 1
    cursor = start

    while cursor <= end:
        if cursor.month == 12:
            year, month = cursor.year + 1, 1
        else:
            year, month = cursor.year, cursor.month + 1
        try:
            next_start = cursor.replace(year=year, month=month)
        except ValueError:
            next_start = cursor.replace(year=year, month=month, day=28)
        period_end = min(next_start - timedelta(days=1), end)
        periods.append(
            {
                "id": cursor.isoformat(),
                "start_date": cursor.isoformat(),
                "end_date": period_end.isoformat(),
                "month_number": month_number,
            }
        )
        month_number += 1
        cursor = next_start

    return periods


def current_period(account: Account, day: str = "") -> dict | None:
    """Return the internship period that contains a date.

    Args:
        account: Profile carrying the internship window.
        day: Date in ``YYYY-MM-DD`` format. Empty means today.

    Returns:
        The containing period, or the nearest future period when the date falls
        before the internship starts, or None when it falls after it ends.
    """
    periods = internship_periods(account)
    if not periods:
        return None

    target = day or today_str()
    for period in periods:
        if period["start_date"] <= target <= period["end_date"]:
            return period
    future = [period for period in periods if period["start_date"] > target]
    return future[0] if future else None
