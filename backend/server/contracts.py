"""Pydantic models describing the App API contract.

These mirror the frontend Zod schemas field for field, so the app and the API
cannot drift. Every field is snake_case, matching the engine's JSON output.
"""

from typing import Literal

from pydantic import BaseModel, Field

AttendanceState = Literal["absent", "future", "holiday", "leave", "not_yet", "off_day", "present"]
SchedulerState = Literal["active", "drift", "missing"]
LastRunStatus = Literal["failed", "never", "sent", "skipped"]
ReminderChannelId = Literal["telegram", "ntfy", "windows"]


class DailyActivity(BaseModel):
    """One day's attendance state."""

    approval: str
    clock_in: str | None
    created_at: str | None
    date: str
    holiday: str | None
    leave_reason: str | None
    state: AttendanceState


class AttendanceSummary(BaseModel):
    """Attendance totals over one internship period."""

    absent_days: int
    end_date: str
    holiday_days: int
    leave_days: int
    month_number: int
    off_days: int
    present_days: int
    start_date: str
    total_days: int


class ReadinessIssue(BaseModel):
    """A setup problem reported to the app."""

    key: str
    message: str


class ReadinessReport(BaseModel):
    """Whether the engine setup is complete."""

    issues: list[ReadinessIssue]
    ready: bool


class PendingApproval(BaseModel):
    """Attendance days still waiting for mentor approval."""

    count: int
    earliest_date: str | None


class TodayStatus(BaseModel):
    """Today's attendance status for the dashboard."""

    can_absen: bool
    created_at: str | None
    date: str
    skip_reason: str | None
    state: AttendanceState


class DashboardResponse(BaseModel):
    """Everything the Ringkasan screen needs."""

    clock_in_time: str
    pending: PendingApproval
    readiness: ReadinessReport
    recent: list[DailyActivity]
    scheduler_state: SchedulerState
    summary: AttendanceSummary
    today: TodayStatus


class CalendarDay(BaseModel):
    """One calendar day row."""

    activity_log: str | None
    approval: str
    clock_in: str | None
    created_at: str | None
    date: str
    holiday: str | None
    holiday_scope: str | None
    leave_reason: str | None
    lesson_learned: str | None
    obstacles: str | None
    state: AttendanceState


class CalendarPeriod(BaseModel):
    """One internship period label."""

    end_date: str
    month_number: int
    start_date: str


class CalendarResponse(BaseModel):
    """The Riwayat calendar for one period."""

    active_period: str
    periods: list[CalendarPeriod]
    rows: list[CalendarDay]


class CurriculumMaterial(BaseModel):
    """One curriculum item."""

    description: str
    duration_days_max: int | None
    duration_days_min: int | None
    id: str
    month: int | None
    sequence: int | None
    subject: str
    type: str


class CurriculumPeriod(BaseModel):
    """One monthly curriculum period."""

    end_date: str
    learning_focus: str | None
    materials: list[CurriculumMaterial]
    month_number: int | None
    report_state: str | None
    source: str
    start_date: str


class CurriculumResponse(BaseModel):
    """The internship curriculum across every period."""

    account: str
    periods: list[CurriculumPeriod]


class CurriculumGrade(BaseModel):
    """A mentor's grade for one curriculum item."""

    grade: str
    subject: str


class MonthlyReport(BaseModel):
    """A mentor's monthly evaluation."""

    curriculum_grades: list[CurriculumGrade]
    end_date: str
    grades: dict[str, str]
    mentor_feedback: str
    start_date: str
    state: str


class MagangHubProfile(BaseModel):
    """The authenticated participant's profile."""

    active: bool
    batch_name: str
    company: str
    company_address: str
    email: str
    end_date: str
    id: str
    job_role: str
    latitude: str
    location: str
    longitude: str
    mentor_email: str
    mentor_name: str
    name: str
    off_days: list[str]
    photo_url: str
    province_code: str
    province_name: str
    start_date: str


class BankAccount(BaseModel):
    """The bank account an allowance is paid into."""

    account_holder_name: str
    account_number: str
    bank_code: str
    bank_name: str


class StipendBlocker(BaseModel):
    """A reason an allowance claim cannot be submitted."""

    code: str
    dates: list[str]
    message: str


class SubmissionWindow(BaseModel):
    """The window during which a claim may be submitted."""

    closes_at: str
    is_open: bool
    opens_at: str


class ClaimReadiness(BaseModel):
    """Whether the next allowance claim can be submitted."""

    blockers: list[StipendBlocker]
    period_end: str
    period_start: str
    ready: bool
    window: SubmissionWindow


class StipendClaim(BaseModel):
    """An allowance claim for one period."""

    absent_days: int
    bank_account: BankAccount
    ineligible_days: int
    missing_days: int
    paid_leave_days: int
    payable_days: int
    period_end: str
    period_start: str
    present_days: int
    rejected_days: int
    result: str
    submitted_at: str | None
    total_working_days: int
    unpaid_leave_days: int


class StipendResponse(BaseModel):
    """Allowance claims and the readiness of the next claim."""

    claims: list[StipendClaim]
    readiness: ClaimReadiness | None


class CredentialStatus(BaseModel):
    """Whether a Siapkerja credential is stored."""

    configured: bool
    username: str


class LoginRequest(BaseModel):
    """A credential pair submitted from the login form."""

    password: str = Field(min_length=1)
    username: str = Field(min_length=1)


class SessionStatus(BaseModel):
    """Whether the app is authenticated for this launch."""

    authenticated: bool
    username: str


class LoginResult(BaseModel):
    """The outcome of a successful login."""

    name: str
    username: str


class TelegramConfig(BaseModel):
    """The Telegram bot settings, hiding the token."""

    chat_id: str
    configured: bool
    token_hint: str


class TelegramInput(BaseModel):
    """A Telegram bot settings update."""

    chat_id: str
    token: str


class NtfyConfig(BaseModel):
    """The ntfy settings."""

    configured: bool
    server: str
    topic: str


class NtfyInput(BaseModel):
    """An ntfy settings update."""

    server: str
    topic: str


class DailyLogDefaults(BaseModel):
    """The daily log text used by automatic attendance."""

    activity_log: str
    lesson_learned: str
    obstacles: str


class AbsenAutomationResponse(BaseModel):
    """The Absen Otomatis screen payload."""

    clock_in_time: str | None
    daily_log: DailyLogDefaults
    issues: list[ReadinessIssue]
    last_run_at: str | None
    last_run_status: LastRunStatus
    next_run_at: str | None
    scheduler_last_run_at: str | None
    scheduler_last_result: int | None
    scheduler_next_run_at: str | None
    scheduler_state: SchedulerState
    today: DailyActivity


class ClockInUpdate(BaseModel):
    """A new automatic attendance clock-in time."""

    clock_in_time: str


class DailyLogUpdate(BaseModel):
    """New daily log defaults."""

    activity_log: str
    lesson_learned: str
    obstacles: str


class ReminderChannel(BaseModel):
    """A notification channel the reminder can use."""

    configured: bool
    detail: str
    enabled: bool
    id: ReminderChannelId
    label: str


class ReminderResponse(BaseModel):
    """The Pengingat Otomatis screen payload."""

    channels: list[ReminderChannel]
    last_run_at: str | None
    last_run_sent: bool
    next_run_at: str | None
    scheduler_last_run_at: str | None
    scheduler_last_result: int | None
    scheduler_next_run_at: str | None
    scheduler_state: SchedulerState
    times: list[str]


class ReminderTimesUpdate(BaseModel):
    """A new list of reminder times."""

    times: list[str]


class ReminderChannelUpdate(BaseModel):
    """A request to enable or disable one reminder channel."""

    channel_id: ReminderChannelId
    enabled: bool


class TestReminderInput(BaseModel):
    """A request to send a test reminder through one channel."""

    channel_id: ReminderChannelId


class TestReminderResult(BaseModel):
    """The outcome of a test reminder."""

    message: str
    sent: bool


class SchedulerStateUpdate(BaseModel):
    """A request to register or remove the attendance task."""

    enabled: bool


class SchedulerStateResponse(BaseModel):
    """The scheduler state after a change."""

    scheduler_state: SchedulerState


class AbsenRunResult(BaseModel):
    """The outcome of an immediate attendance run."""

    date: str
    message: str
    sent: bool
    skipped: bool


class ManualAbsenInput(BaseModel):
    """Daily log text typed in the manual attendance form."""

    activity_log: str
    lesson_learned: str
    obstacles: str = ""
