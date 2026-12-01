"""Tests for the JSON output actions and doctor."""

import json

import app.commands as commands
from app.models.attendance import DailyLog
from tests.support import build_account


def test_me_outputs_profile(capsys):
    svc = _MeService()
    assert commands.cmd_me(svc) == 0
    out = capsys.readouterr().out
    assert "Dito Rifki Irawan" in out
    assert "KOTA ADM. JAKARTA SELATAN" in out


def test_me_json_matches_contract(monkeypatch):
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    assert commands.cmd_me(_MeService(), as_json=True) == 0
    payload = captured[0]
    assert payload["id"] == "8bee3d0a-1849-40da-ae9c-4eca1ed5920e"
    assert payload["off_days"] == ["SATURDAY", "SUNDAY"]
    assert payload["latitude"] == "-6.2253422"
    assert "photo_url" in payload


def test_curriculum_json_lists_periods(monkeypatch):
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)

    class FakeDev:
        def all_curriculums(self, account):
            return [_period()]

    monkeypatch.setattr(commands, "DevelopmentService", lambda: FakeDev())
    assert commands.cmd_curriculum(_MeService(), as_json=True) == 0
    assert captured[0]["periods"][0]["month_number"] == 1
    assert captured[0]["periods"][0]["materials"][0]["subject"] == "Orientasi"


def test_curriculum_json_carries_material_details(monkeypatch):
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)

    class FakeDev:
        def all_curriculums(self, account):
            return [_period()]

    monkeypatch.setattr(commands, "DevelopmentService", lambda: FakeDev())
    assert commands.cmd_curriculum(_MeService(), as_json=True) == 0
    material = captured[0]["periods"][0]["materials"][0]
    assert material["type"] == "practice"
    assert material["month"] == 1
    assert material["duration_days_min"] == 1
    assert material["duration_days_max"] == 14
    assert captured[0]["periods"][0]["report_state"] == "IN_PROGRESS"


def test_reports_json_lists_grades(monkeypatch):
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)

    class FakeDev:
        def monthly_reports(self, account):
            return [_report()]

    monkeypatch.setattr(commands, "DevelopmentService", lambda: FakeDev())
    assert commands.cmd_reports(_MeService(), as_json=True) == 0
    assert captured[0][0]["grades"]["attitude"] == "EXCELLENT"


def test_stipend_json_includes_readiness(monkeypatch):
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)

    class FakeDev:
        def claims(self, period):
            return [_claim()]

        def readiness(self, account, period_start):
            return _readiness(period_start)

    monkeypatch.setattr(commands, "DevelopmentService", lambda: FakeDev())
    assert commands.cmd_stipend(_MeService(), as_json=True) == 0
    assert captured[0]["claims"][0]["result"] == "PAYMENT_DUE"
    assert captured[0]["readiness"]["ready"] is False
    assert captured[0]["readiness"]["blockers"][0]["code"] == "MONTHLY_REPORT_INCOMPLETE"


def test_stipend_json_includes_claim_breakdown(monkeypatch):
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)

    class FakeDev:
        def claims(self, period):
            return [_claim()]

        def readiness(self, account, period_start):
            return _readiness(period_start)

    monkeypatch.setattr(commands, "DevelopmentService", lambda: FakeDev())
    assert commands.cmd_stipend(_MeService(), as_json=True) == 0
    claim = captured[0]["claims"][0]
    assert claim["submitted_at"] == "2026-11-09T21:14:06.487154+07:00"
    assert claim["paid_leave_days"] == 1
    assert claim["rejected_days"] == 0
    assert claim["ineligible_days"] == 0


def test_stipend_json_includes_bank_account(monkeypatch):
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)

    class FakeDev:
        def claims(self, period):
            return [_claim()]

        def readiness(self, account, period_start):
            return _readiness(period_start)

    monkeypatch.setattr(commands, "DevelopmentService", lambda: FakeDev())
    assert commands.cmd_stipend(_MeService(), as_json=True) == 0
    bank = captured[0]["claims"][0]["bank_account"]
    assert bank["account_holder_name"] == "DITO RIFKI IRAWAN"
    assert bank["account_number"] == "******7303"
    assert bank["bank_code"] == "BSI"
    assert bank["bank_name"] == "PT. Bank Syariah Indonesia Tbk"


def test_stipend_targets_current_period(monkeypatch):
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    seen = {}

    class FakeDev:
        def claims(self, period):
            return []

        def readiness(self, account, period_start):
            seen["period"] = period_start
            return _readiness(period_start)

    monkeypatch.setattr(commands, "DevelopmentService", lambda: FakeDev())
    account = build_account()
    svc = _MeService(account=account)
    monkeypatch.setattr(
        commands, "current_period", lambda acc, day="": {"start_date": "2026-11-10"}
    )
    assert commands.cmd_stipend(svc, as_json=True) == 0
    assert seen["period"] == "2026-11-10"


def test_stipend_explicit_period_skips_readiness(monkeypatch):
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)

    class FakeDev:
        def claims(self, period):
            return []

        def readiness(self, account, period_start):
            raise AssertionError("tidak boleh memanggil readiness")

    monkeypatch.setattr(commands, "DevelopmentService", lambda: FakeDev())
    assert commands.cmd_stipend(_MeService(), period="2026-10-10", as_json=True) == 0
    assert captured[0]["readiness"] is None


def test_doctor_fails_on_bad_login(monkeypatch, capsys, fill_env):
    fill_env()

    class BrokenSvc:
        def login(self):
            raise Exception("kredensial salah")

    monkeypatch.setattr(commands, "AttendanceService", lambda: BrokenSvc())
    assert commands.cmd_doctor() == 1
    assert "Login gagal" in capsys.readouterr().out


def test_json_is_valid_utf8(monkeypatch):
    captured = []
    monkeypatch.setattr(commands, "_print_json", captured.append)
    commands.cmd_me(_MeService(), as_json=True)
    assert json.loads(json.dumps(captured[0], ensure_ascii=False))["name"] == "Dito Rifki Irawan"


class _MeService:
    def __init__(self, account=None):
        self.account = account or build_account()

    def me(self):
        return self.account

    def get_log(self, date):
        return DailyLog({"id": 1, "date": date})


def _period():
    from app.models.development import CurriculumPeriod

    return CurriculumPeriod(
        {
            "period": {"id": "2026-08-10", "month_number": 1},
            "curriculum": {
                "materials": [
                    {
                        "id": "a",
                        "subject": "Orientasi",
                        "type": "practice",
                        "month": 1,
                        "duration_days_min": 1,
                        "duration_days_max": 14,
                    }
                ]
            },
            "monthly_report_state": "IN_PROGRESS",
        }
    )


def _report():
    from app.models.development import MonthlyReport

    return MonthlyReport({"id": 1, "state": "COMPLETED", "attitude_grade": "EXCELLENT"})


def _claim():
    from app.models.development import StipendClaim

    return StipendClaim(
        {
            "id": 1,
            "period_start": "2026-10-10",
            "period_end": "2026-11-09",
            "result": "PAYMENT_DUE",
            "submitted_at": "2026-11-09T21:14:06.487154+07:00",
            "total_working_days": 21,
            "payable_days": 20,
            "present_days": 20,
            "paid_leave_days": 1,
            "unpaid_leave_days": 0,
            "missing_days": 1,
            "absent_days": 0,
            "rejected_days": 0,
            "ineligible_days": 0,
            "bank_account": {
                "account_holder_name": "DITO RIFKI IRAWAN",
                "account_number": "******7303",
                "bank_code": "BSI",
                "bank_name": "PT. Bank Syariah Indonesia Tbk",
            },
        }
    )


def _readiness(period_start):
    from app.models.development import ClaimReadiness

    return ClaimReadiness(
        {
            "ready": False,
            "period_start": period_start,
            "period_end": "2026-12-09",
            "submission_window": {"is_open": False},
            "blockers": [
                {"code": "MONTHLY_REPORT_INCOMPLETE", "message": "Evaluasi bulanan belum selesai."}
            ],
        }
    )
