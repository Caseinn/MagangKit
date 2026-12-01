"""Holiday calendar from the MagangHub Monev API."""

from app.api.client import ApiClient
from app.auth.sso import get_access_token

PAGE_LIMIT = 200
MAX_PAGES = 10


class Holiday:
    """A single holiday record."""

    def __init__(self, data: dict):
        """Initialize from API response JSON.

        Args:
            data: Holiday data from the API.
        """
        self.id: int | None = data.get("id")
        self.date: str = data["date"]
        self.name: str = data.get("name") or ""
        self.type: str = data.get("type") or ""
        self.scope: str = data.get("scope") or ""
        self.province_code: str = data.get("province_code") or ""

    @property
    def is_national(self) -> bool:
        """Report whether the holiday applies nationwide.

        Returns:
            ``True`` when the holiday scope is ``NATIONAL``.
        """
        return self.scope.upper() == "NATIONAL"

    def applies_to(self, province_code: str) -> bool:
        """Report whether the holiday applies to a province.

        National holidays always apply; provincial ones only match their
        own ``province_code``.

        Args:
            province_code: Province code from the participant profile.

        Returns:
            ``True`` when the holiday applies to the given province.
        """
        if self.is_national:
            return True
        return bool(province_code) and self.province_code == province_code


class HolidayService:
    """Service for reading the holiday calendar.

    The calendar is fetched once and cached, so checking several dates
    costs a single API request.
    """

    def __init__(self):
        """Initialize with no API client; the client is created on first use."""
        self._client: ApiClient | None = None
        self._cache: list[Holiday] | None = None

    def _ensure_client(self) -> None:
        """Create the API client on first use."""
        if not self._client:
            self._client = ApiClient(get_access_token())

    def list_holidays(self) -> list[Holiday]:
        """Fetch every holiday visible to the account, following pagination.

        Returns:
            Holiday list, cached after the first successful call.

        Raises:
            ApiError: When the API rejects the request.
            requests.exceptions.RequestException: When the network call fails.
        """
        if self._cache is not None:
            return self._cache

        self._ensure_client()
        holidays: list[Holiday] = []
        page = 1
        while page <= MAX_PAGES:
            response = self._client.get("/holidays", params={"page": page, "limit": PAGE_LIMIT})
            rows = response.get("data") or []
            if not rows:
                break
            holidays.extend(Holiday(row) for row in rows)
            total = response.get("total")
            if isinstance(total, int) and len(holidays) >= total:
                break
            page += 1

        self._cache = holidays
        return holidays

    def find(self, date: str, province_code: str = "") -> Holiday | None:
        """Return the holiday that applies to a date.

        Args:
            date: Date in ``YYYY-MM-DD`` format.
            province_code: Province code used to match regional holidays.

        Returns:
            The applicable holiday, or None when that date is a workday.
        """
        for holiday in self.list_holidays():
            if holiday.date == date and holiday.applies_to(province_code):
                return holiday
        return None
