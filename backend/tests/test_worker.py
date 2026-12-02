"""Tests for the worker request protocol in ``main.py``."""

import main


class _FakeService:
    """Stand-in service that records logins."""

    def __init__(self):
        """Start with no logins recorded."""
        self.logins = 0

    def login(self):
        """Record one login call."""
        self.logins += 1


def test_worker_api_dispatches_action(monkeypatch):
    monkeypatch.setattr(main.actions, "dispatch", lambda action, payload: {"action": action})

    response = main._worker_response(
        {"kind": "api", "action": "automation", "payload": {}}, _FakeService()
    )

    assert response == {"ok": True, "value": {"action": "automation"}}


def test_worker_api_reports_errors(monkeypatch):
    def _raise(action, payload):
        raise ValueError("Aksi tidak dikenal: x")

    monkeypatch.setattr(main.actions, "dispatch", _raise)

    response = main._worker_response({"kind": "api", "action": "x", "payload": {}}, _FakeService())

    assert response == {"ok": False, "error": "Aksi tidak dikenal: x"}


def test_worker_read_returns_printed_json(monkeypatch):
    service = _FakeService()

    def _read(svc, action, extra, payload):
        print('{"active_period": "2026-01-01"}')
        return 0

    monkeypatch.setattr(main, "_dispatch_read", _read)

    response = main._worker_response({"kind": "read", "action": "calendar"}, service)

    assert response == {"ok": True, "value": {"active_period": "2026-01-01"}}
    assert service.logins == 1


def test_worker_read_failure_returns_error(monkeypatch):
    monkeypatch.setattr(main, "_dispatch_read", lambda svc, action, extra, payload: 1)

    response = main._worker_response({"kind": "read", "action": "dashboard"}, _FakeService())

    assert response["ok"] is False


def test_worker_rejects_unknown_kind():
    response = main._worker_response({"kind": "other", "action": "x"}, _FakeService())

    assert response["ok"] is False
