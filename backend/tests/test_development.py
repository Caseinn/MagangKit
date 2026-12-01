"""Tests for curriculum, monthly reports, and stipend claims."""

from app.models.development import (
    ClaimReadiness,
    CurriculumPeriod,
    DevelopmentService,
    MonthlyReport,
    StipendClaim,
)
from tests.support import build_account


def test_curriculum_period_parsing():
    period = CurriculumPeriod(
        {
            "period": {
                "id": "2026-11-10",
                "start_date": "2026-11-10",
                "end_date": "2026-12-09",
                "month_number": 4,
            },
            "curriculum": {
                "source": "MAGANGHUB",
                "materials": [
                    {"id": "a", "subject": "Advanced Tools", "type": "practice", "sequence": 4}
                ],
            },
            "learning_focus": None,
            "monthly_report_state": None,
        }
    )
    assert period.month_number == 4
    assert period.source == "MAGANGHUB"
    assert period.materials[0].subject == "Advanced Tools"


def test_monthly_report_parsing():
    report = MonthlyReport(
        {
            "id": 648622,
            "year_month": "2026-11-01",
            "start_date": "2026-10-10",
            "end_date": "2026-11-09",
            "state": "COMPLETED",
            "mentor_feedback": "Bagus",
            "attendance_discipline_grade": "EXCELLENT",
            "attitude_grade": "EXCELLENT",
            "teamwork_grade": "GOOD",
            "curriculum_assessments": [
                {"subject": "Technical Deep Dive", "grade": "EXCELLENT", "sequence": 3}
            ],
        }
    )
    assert report.state == "COMPLETED"
    assert report.grades["attendance_discipline"] == "EXCELLENT"
    assert report.grades["teamwork"] == "GOOD"
    assert report.grades["communication"] == ""
    assert report.curriculum_grades[0].subject == "Technical Deep Dive"


def test_monthly_reports_lists_all():
    svc = DevelopmentService()

    class FakeApiClient:
        def get(self, path, params=None):
            assert path == "/monthly-reports"
            assert params["participant_id"] == "acc-1"
            return {"data": [{"id": 1, "year_month": "2026-11-01", "state": "COMPLETED"}]}

    svc._client = FakeApiClient()
    reports = svc.monthly_reports(build_account(id="acc-1"))
    assert len(reports) == 1
    assert reports[0].state == "COMPLETED"


def test_stipend_claim_parsing():
    claim = StipendClaim(
        {
            "id": 150782,
            "period_start": "2026-10-10",
            "period_end": "2026-11-09",
            "result": "PAYMENT_DUE",
            "total_working_days": 21,
            "payable_days": 20,
            "present_days": 20,
            "missing_days": 1,
        }
    )
    assert claim.result == "PAYMENT_DUE"
    assert claim.total_working_days == 21
    assert claim.missing_days == 1


def test_stipend_claim_reads_bank_account():
    claim = StipendClaim(
        {
            "id": 150782,
            "bank_account": {
                "account_holder_name": "DITO RIFKI IRAWAN",
                "account_number": "******7303",
                "bank_code": "BSI",
                "bank_id": "722cdadf-3c11-443e-bd55-3b8ecd7efee9",
                "bank_name": "PT. Bank Syariah Indonesia Tbk",
            },
        }
    )
    assert claim.bank_account.holder_name == "DITO RIFKI IRAWAN"
    assert claim.bank_account.account_number == "******7303"
    assert claim.bank_account.bank_code == "BSI"
    assert claim.bank_account.bank_name == "PT. Bank Syariah Indonesia Tbk"
    assert claim.bank_account.is_empty is False


def test_stipend_claim_without_bank_account_is_empty():
    claim = StipendClaim({"id": 150782})
    assert claim.bank_account.is_empty is True


def test_claims_pass_period_filter():
    svc = DevelopmentService()
    calls = []

    class FakeApiClient:
        def get(self, path, params=None):
            calls.append(params)
            return {"data": []}

    svc._client = FakeApiClient()
    svc.claims("2026-10-10")
    assert calls[0]["period_start"] == "2026-10-10"


def test_claims_without_period_lists_everything():
    svc = DevelopmentService()
    calls = []

    class FakeApiClient:
        def get(self, path, params=None):
            calls.append(params)
            return {"data": []}

    svc._client = FakeApiClient()
    svc.claims()
    assert "period_start" not in calls[0]


def test_readiness_parsing_shows_blockers():
    readiness = ClaimReadiness(
        {
            "ready": False,
            "period_start": "2026-11-10",
            "period_end": "2026-12-09",
            "schedule_id": "batch",
            "submission_window": {
                "opens_at": "2026-12-09T16:00:00+07:00",
                "closes_at": "2026-12-11T23:59:59+07:00",
                "is_open": False,
                "time_zone": "WIB",
            },
            "requirements": {"bank_account": True},
            "blockers": [
                {
                    "code": "ATTENDANCE_PENDING_APPROVAL",
                    "message": "Masih ada kehadiran yang menunggu keputusan Mentor.",
                    "dates": ["2026-11-30"],
                }
            ],
        }
    )
    assert readiness.ready is False
    assert readiness.window.is_open is False
    assert readiness.blockers[0].code == "ATTENDANCE_PENDING_APPROVAL"
    assert readiness.blockers[0].dates == ["2026-11-30"]


def test_readiness_passes_schedule_id_from_batch():
    svc = DevelopmentService()
    calls = []

    class FakeApiClient:
        def get(self, path, params=None):
            calls.append((path, params))
            return {"data": {"ready": True, "blockers": []}}

    svc._client = FakeApiClient()
    account = build_account(internship_batch_id="batch-123")
    svc.readiness(account, "2026-11-10")
    assert calls[0][1]["schedule_id"] == "batch-123"
    assert calls[0][1]["participant_id"] == account.id


def test_all_curriculums_skips_periods_without_placement():
    svc = DevelopmentService()
    calls = []

    class FakeApiClient:
        def get(self, path, params=None):
            calls.append(path)
            if path.endswith("2026-10-10/curriculum"):
                raise Exception("Penempatan peserta tidak ditemukan")
            return {
                "data": {
                    "period": {"id": path.split("/")[-2], "month_number": 1},
                    "curriculum": {"materials": []},
                }
            }

    svc._client = FakeApiClient()
    periods = svc.all_curriculums(build_account())
    assert len(periods) == 5
    assert len(calls) == 6
