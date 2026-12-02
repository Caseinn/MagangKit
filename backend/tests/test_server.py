"""Tests for the App API endpoints and session gate."""

import pytest
from fastapi.testclient import TestClient

import server.main as server_main
from server.engine import EngineError


@pytest.fixture
def client():
    """Return a test client with the engine calls stubbed out."""
    return TestClient(server_main.create_app())


def _stub_api(monkeypatch, result=None, error=None):
    """Replace the app engine bridge with a stub."""

    def _call(action, payload=None):
        if error:
            raise EngineError(error)
        return result

    monkeypatch.setattr(server_main, "api_action", _call)


def _stub_read(monkeypatch, result=None, error=None):
    """Replace the read engine bridge with a stub."""

    def _call(action, extra=None):
        if error:
            raise EngineError(error)
        return result

    monkeypatch.setattr(server_main, "read_action", _call)


def _login(client, monkeypatch, name="Peserta", username="peserta"):
    """Authenticate the test client through the stubbed engine."""
    _stub_api(monkeypatch, {"name": name, "username": username})
    response = client.post("/api/login", json={"username": username, "password": "sandi"})
    assert response.status_code == 200
    return response


def test_session_starts_unauthenticated(client):
    response = client.get("/api/session")
    assert response.status_code == 200
    assert response.json()["authenticated"] is False


def test_protected_endpoint_requires_login(client):
    response = client.get("/api/automation")
    assert response.status_code == 401


def test_login_marks_session_authenticated(client, monkeypatch):
    _login(client, monkeypatch)
    response = client.get("/api/session")
    assert response.json() == {"authenticated": True, "username": "peserta"}


def test_protected_endpoint_works_after_login(client, monkeypatch):
    _login(client, monkeypatch)
    _stub_api(monkeypatch, {"scheduler_state": "active"})
    response = client.get("/api/scheduler")
    assert response.status_code == 200
    assert response.json() == {"scheduler_state": "active"}


def test_login_rejection_is_401(client, monkeypatch):
    _stub_api(monkeypatch, error="kredensial salah")
    response = client.post("/api/login", json={"username": "peserta", "password": "salah"})
    assert response.status_code == 401


def test_logout_clears_session(client, monkeypatch):
    _login(client, monkeypatch)
    client.delete("/api/session")
    assert client.get("/api/session").json()["authenticated"] is False
    assert client.get("/api/automation").status_code == 401


def test_login_passes_payload(client, monkeypatch):
    seen = {}

    def _call(action, payload=None):
        seen["action"] = action
        seen["payload"] = payload
        return {"name": "Peserta", "username": payload["username"]}

    monkeypatch.setattr(server_main, "api_action", _call)
    client.post("/api/login", json={"username": "peserta", "password": "sandi"})
    assert seen["action"] == "login"
    assert seen["payload"] == {"username": "peserta", "password": "sandi"}


def test_engine_error_maps_to_400(client, monkeypatch):
    _login(client, monkeypatch)
    _stub_api(monkeypatch, error="Jam absen tidak valid")
    response = client.put("/api/automation/clock-in", json={"clock_in_time": "99:99"})
    assert response.status_code == 400


def test_read_engine_error_maps_to_502(client, monkeypatch):
    _login(client, monkeypatch)
    _stub_read(monkeypatch, error="Engine gagal")
    response = client.get("/api/dashboard")
    assert response.status_code == 502


def test_reminder_scheduler_passes_enabled(client, monkeypatch):
    _login(client, monkeypatch)
    seen = {}

    def _call(action, payload=None):
        seen["action"] = action
        seen["payload"] = payload
        return {"scheduler_state": "active"}

    monkeypatch.setattr(server_main, "api_action", _call)
    response = client.put("/api/reminder/scheduler", json={"enabled": True})
    assert response.status_code == 200
    assert response.json() == {"scheduler_state": "active"}
    assert seen == {"action": "reminder-scheduler", "payload": {"enabled": True}}


def test_reminder_channel_passes_toggle(client, monkeypatch):
    _login(client, monkeypatch)
    seen = {}
    result = {
        "channels": [
            {
                "configured": True,
                "detail": "Nonaktif. Aktifkan untuk menerima pengingat.",
                "enabled": False,
                "id": "windows",
                "label": "Notifikasi Windows",
            }
        ],
        "last_run_at": None,
        "last_run_sent": False,
        "next_run_at": None,
        "scheduler_last_result": None,
        "scheduler_last_run_at": None,
        "scheduler_next_run_at": None,
        "scheduler_state": "missing",
        "times": ["16:00"],
    }

    def _call(action, payload=None):
        seen["action"] = action
        seen["payload"] = payload
        return result

    monkeypatch.setattr(server_main, "api_action", _call)
    response = client.put("/api/reminder/channel", json={"channel_id": "windows", "enabled": False})
    assert response.status_code == 200
    assert response.json()["channels"][0]["enabled"] is False
    assert seen == {
        "action": "set-channel",
        "payload": {"channel_id": "windows", "enabled": False},
    }


def test_test_reminder_passes_channel_id(client, monkeypatch):
    _login(client, monkeypatch)
    seen = {}

    def _call(action, payload=None):
        seen["action"] = action
        seen["payload"] = payload
        return {"message": "ok", "sent": True}

    monkeypatch.setattr(server_main, "api_action", _call)
    response = client.post("/api/reminder/test", json={"channel_id": "telegram"})
    assert response.status_code == 200
    assert seen == {"action": "test-reminder", "payload": {"channel_id": "telegram"}}


def test_test_reminder_rejects_unknown_channel(client, monkeypatch):
    _login(client, monkeypatch)
    response = client.post("/api/reminder/test", json={"channel_id": "email"})
    assert response.status_code == 422


def test_reports_endpoint_returns_list(client, monkeypatch):
    _login(client, monkeypatch)
    _stub_read(
        monkeypatch,
        [
            {
                "curriculum_grades": [{"grade": "EXCELLENT", "subject": "X"}],
                "end_date": "2026-11-09",
                "grades": {"attitude": "EXCELLENT"},
                "mentor_feedback": "ok",
                "start_date": "2026-10-10",
                "state": "COMPLETED",
            }
        ],
    )
    response = client.get("/api/reports")
    assert response.status_code == 200
    assert response.json()[0]["grades"]["attitude"] == "EXCELLENT"


def test_protected_endpoint_requires_session_cookie(client, monkeypatch):
    _login(client, monkeypatch)
    client.cookies.clear()
    assert client.get("/api/automation").status_code == 401


def test_login_sets_httponly_strict_cookie(client, monkeypatch):
    response = _login(client, monkeypatch)
    cookie = response.headers["set-cookie"].lower()
    assert server_main.SESSION_COOKIE in cookie
    assert "httponly" in cookie
    assert "samesite=strict" in cookie


def test_foreign_origin_unsafe_request_is_rejected(client, monkeypatch):
    _login(client, monkeypatch)
    response = client.post("/api/absen/run", headers={"Origin": "http://evil.example"})
    assert response.status_code == 403


def test_same_origin_unsafe_request_is_allowed(client, monkeypatch):
    _login(client, monkeypatch)
    _stub_api(monkeypatch, {"date": "2026-12-02", "message": "ok", "sent": True, "skipped": False})
    response = client.post("/api/absen/run", headers={"Origin": "http://testserver"})
    assert response.status_code == 200


def test_untrusted_host_is_rejected(client):
    response = client.get("/api/session", headers={"Host": "evil.example"})
    assert response.status_code == 400


def test_api_docs_are_disabled():
    app = server_main.create_app()
    assert app.openapi_url is None
    assert app.docs_url is None
    assert app.redoc_url is None


@pytest.mark.parametrize(
    "path",
    ["/../../.env", "/..%2f..%2f.env", "/C:/Windows/win.ini", "//server/share/file"],
)
def test_static_route_never_escapes_build_root(client, path):
    response = client.get(path)
    assert response.status_code in (200, 404)
    assert b"SIAPKERJA_PASSWORD" not in response.content
    assert b"TELEGRAM_BOT_TOKEN=" not in response.content


def test_static_candidate_rejects_escape_paths():
    assert server_main._static_candidate("../../.env") is None
    assert server_main._static_candidate("C:/Windows/win.ini") is None
    assert server_main._static_candidate("//server/share/file") is None
    assert server_main._static_candidate("") is None


def test_static_candidate_accepts_build_file(tmp_path, monkeypatch):
    build = tmp_path / "dist"
    build.mkdir()
    (build / "index.html").write_text("ok", encoding="utf-8")
    monkeypatch.setattr(server_main, "FRONTEND_DIST", build)
    assert server_main._static_candidate("index.html") == (build / "index.html").resolve()


def test_frontend_dist_uses_bundle_when_frozen(monkeypatch, tmp_path):
    monkeypatch.setattr(server_main.sys, "frozen", True, raising=False)
    monkeypatch.setattr(server_main.sys, "_MEIPASS", str(tmp_path), raising=False)

    assert server_main._frontend_dist() == tmp_path / "frontend" / "dist"
