"""Internship curriculum, monthly evaluations, and allowance claims."""

from app.api.client import ApiClient
from app.auth.sso import get_access_token
from app.models.attendance import Account, internship_periods


class CurriculumMaterial:
    """A single curriculum item inside a period."""

    def __init__(self, data: dict):
        """Initialize from API response JSON.

        Args:
            data: Material data from the API.
        """
        self.id: str = data.get("id") or ""
        self.subject: str = data.get("subject") or ""
        self.description: str = data.get("description") or ""
        self.type: str = data.get("type") or ""
        self.month: int | None = data.get("month")
        self.sequence: int | None = data.get("sequence")
        self.duration_days_min: int | None = data.get("duration_days_min")
        self.duration_days_max: int | None = data.get("duration_days_max")


class CurriculumPeriod:
    """One monthly curriculum period with its materials."""

    def __init__(self, data: dict):
        """Initialize from the curriculum endpoint payload.

        Args:
            data: The ``data`` object returned by the curriculum endpoint.
        """
        period = data.get("period") or {}
        self.id: str = period.get("id") or ""
        self.start_date: str = period.get("start_date") or ""
        self.end_date: str = period.get("end_date") or ""
        self.month_number: int | None = period.get("month_number")
        curriculum = data.get("curriculum") or {}
        self.source: str = curriculum.get("source") or ""
        self.materials: list[CurriculumMaterial] = [
            CurriculumMaterial(row) for row in curriculum.get("materials") or []
        ]
        self.learning_focus: str | None = data.get("learning_focus")
        self.report_state: str | None = data.get("monthly_report_state")


class CurriculumGrade:
    """A mentor's grade for one curriculum item."""

    def __init__(self, data: dict):
        """Initialize from a monthly report assessment entry.

        Args:
            data: Assessment data from the API.
        """
        self.subject: str = data.get("subject") or ""
        self.grade: str = data.get("grade") or ""
        self.type: str = data.get("type") or ""
        self.sequence: int | None = data.get("sequence")


class MonthlyReport:
    """A mentor's monthly evaluation of the participant."""

    ASPECTS = (
        "attendance_discipline",
        "attitude",
        "communication",
        "initiative_responsibility",
        "adaptability",
        "technical_knowledge",
        "productivity",
        "teamwork",
    )

    def __init__(self, data: dict):
        """Initialize from monthly report JSON.

        Args:
            data: Report data from the API.
        """
        self.id: int = data["id"]
        self.year_month: str = data.get("year_month") or ""
        self.start_date: str = data.get("start_date") or ""
        self.end_date: str = data.get("end_date") or ""
        self.state: str = data.get("state") or ""
        self.mentor_feedback: str = data.get("mentor_feedback") or ""
        self.completed_at: str | None = data.get("completed_at")
        self.grades: dict[str, str] = {
            aspect: data.get(f"{aspect}_grade") or "" for aspect in self.ASPECTS
        }
        self.curriculum_grades: list[CurriculumGrade] = [
            CurriculumGrade(row) for row in data.get("curriculum_assessments") or []
        ]


class StipendBlocker:
    """A reason an allowance claim cannot be submitted yet."""

    def __init__(self, data: dict):
        """Initialize from a readiness blocker entry.

        Args:
            data: Blocker data from the API.
        """
        self.code: str = data.get("code") or ""
        self.message: str = data.get("message") or ""
        self.dates: list[str] = list(data.get("dates") or [])


class BankAccount:
    """The bank account an allowance is paid into."""

    def __init__(self, data: dict):
        """Initialize from a claim's bank account block.

        Args:
            data: Bank account data from the API.
        """
        self.holder_name: str = data.get("account_holder_name") or ""
        self.account_number: str = data.get("account_number") or ""
        self.bank_code: str = data.get("bank_code") or ""
        self.bank_name: str = data.get("bank_name") or ""

    @property
    def is_empty(self) -> bool:
        """Report whether the block carries no account details.

        Returns:
            ``True`` when neither a holder name nor an account number is present.
        """
        return not self.holder_name and not self.account_number


class StipendClaim:
    """An allowance claim for one period."""

    def __init__(self, data: dict):
        """Initialize from a stipend claim entry.

        Args:
            data: Claim data from the API.
        """
        self.id: int = data["id"]
        self.period_start: str = data.get("period_start") or ""
        self.period_end: str = data.get("period_end") or ""
        self.result: str = data.get("result") or ""
        self.submitted_at: str | None = data.get("submitted_at")
        self.bank_account = BankAccount(data.get("bank_account") or {})
        self.total_working_days: int = data.get("total_working_days") or 0
        self.payable_days: int = data.get("payable_days") or 0
        self.present_days: int = data.get("present_days") or 0
        self.paid_leave_days: int = data.get("paid_leave_days") or 0
        self.unpaid_leave_days: int = data.get("unpaid_leave_days") or 0
        self.absent_days: int = data.get("absent_days") or 0
        self.rejected_days: int = data.get("rejected_days") or 0
        self.missing_days: int = data.get("missing_days") or 0
        self.ineligible_days: int = data.get("ineligible_days") or 0


class SubmissionWindow:
    """The window during which a claim may be submitted."""

    def __init__(self, data: dict):
        """Initialize from a readiness submission window.

        Args:
            data: Submission window data from the API.
        """
        self.opens_at: str = data.get("opens_at") or ""
        self.closes_at: str = data.get("closes_at") or ""
        self.is_open: bool = bool(data.get("is_open"))
        self.time_zone: str = data.get("time_zone") or ""


class ClaimReadiness:
    """Whether the next allowance claim can be submitted, and why not."""

    def __init__(self, data: dict):
        """Initialize from a readiness payload.

        Args:
            data: Readiness data from the API.
        """
        self.ready: bool = bool(data.get("ready"))
        self.period_start: str = data.get("period_start") or ""
        self.period_end: str = data.get("period_end") or ""
        self.schedule_id: str = data.get("schedule_id") or ""
        self.window = SubmissionWindow(data.get("submission_window") or {})
        self.requirements: dict = dict(data.get("requirements") or {})
        self.blockers: list[StipendBlocker] = [
            StipendBlocker(row) for row in data.get("blockers") or []
        ]


class DevelopmentService:
    """Service for curriculum, evaluations, and allowance claims."""

    def __init__(self):
        """Initialize with no API client; the client is created on first use."""
        self._client: ApiClient | None = None

    def _ensure_client(self) -> None:
        """Create the API client on first use."""
        if not self._client:
            self._client = ApiClient(get_access_token())

    def curriculum(self, account: Account, period_start: str) -> CurriculumPeriod:
        """Fetch the curriculum of one period.

        Args:
            account: Profile carrying the participant id.
            period_start: Period start date in ``YYYY-MM-DD`` format.

        Returns:
            The curriculum period and its materials.
        """
        self._ensure_client()
        response = self._client.get(f"/participants/{account.id}/periods/{period_start}/curriculum")
        return CurriculumPeriod(response["data"])

    def all_curriculums(self, account: Account) -> list[CurriculumPeriod]:
        """Fetch the curriculum of every internship period.

        Periods where the portal has no placement are skipped, so a partial
        internship still returns what it can.

        Args:
            account: Profile carrying the internship window.

        Returns:
            Curriculum periods in chronological order.
        """
        results: list[CurriculumPeriod] = []
        for period in internship_periods(account):
            try:
                results.append(self.curriculum(account, period["start_date"]))
            except Exception:
                continue
        return results

    def monthly_reports(self, account: Account) -> list[MonthlyReport]:
        """Fetch every monthly evaluation of the participant.

        Args:
            account: Profile carrying the participant id.

        Returns:
            Monthly reports sorted newest first.
        """
        self._ensure_client()
        response = self._client.get("/monthly-reports", params={"participant_id": account.id})
        return [MonthlyReport(row) for row in response.get("data") or []]

    def claims(self, period_start: str = "") -> list[StipendClaim]:
        """Fetch allowance claims, optionally scoped to one period.

        Args:
            period_start: Period start date in ``YYYY-MM-DD`` format, or empty
                to fetch every claim.

        Returns:
            Claims sorted newest first.
        """
        self._ensure_client()
        params = {"period_start": period_start} if period_start else {"limit": 100}
        response = self._client.get("/payment/claims", params=params)
        return [StipendClaim(row) for row in response.get("data") or []]

    def readiness(self, account: Account, period_start: str) -> ClaimReadiness:
        """Fetch claim readiness, including blockers, for one period.

        Args:
            account: Profile carrying the participant and schedule ids.
            period_start: Period start date in ``YYYY-MM-DD`` format.

        Returns:
            The readiness state and its blockers.
        """
        self._ensure_client()
        response = self._client.get(
            "/payment/claims/readiness",
            params={
                "participant_id": account.id,
                "schedule_id": account.batch_id,
                "period_start": period_start,
            },
        )
        return ClaimReadiness(response["data"])
