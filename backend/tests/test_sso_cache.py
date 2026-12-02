"""Tests for access-token caching across engine calls."""

import time

import pytest

import app.auth.sso as sso


@pytest.fixture(autouse=True)
def _isolate(monkeypatch, tmp_path):
    """Reset the in-memory cache and point the login lock at a temp file."""
    sso._token_cache.clear()
    monkeypatch.setattr(sso, "LOGIN_LOCK_FILE", tmp_path / ".login.lock")
    monkeypatch.setattr(sso, "get_username", lambda: "peserta")
    monkeypatch.setattr(sso, "get_password", lambda: "sandi")


def _no_shared_token(monkeypatch):
    monkeypatch.setattr(sso, "read_cached_token", lambda username: None)
    monkeypatch.setattr(sso, "store_cached_token", lambda username, token, expires_at: None)
    monkeypatch.setattr(sso, "clear_cached_token", lambda: None)


def test_stored_credentials_reuse_the_cached_token(monkeypatch):
    _no_shared_token(monkeypatch)
    calls = []
    monkeypatch.setattr(sso, "_login", lambda username, password: calls.append(username) or "tok")

    assert sso.get_access_token() == "tok"
    assert sso.get_access_token() == "tok"
    assert calls == ["peserta"]


def test_explicit_credentials_always_authenticate(monkeypatch):
    _no_shared_token(monkeypatch)
    calls = []
    monkeypatch.setattr(sso, "_login", lambda username, password: calls.append(username) or "tok")

    sso.get_access_token("peserta", "sandi")
    sso.get_access_token("peserta", "sandi")
    assert calls == ["peserta", "peserta"]


def test_force_reuses_a_token_refreshed_by_another_worker(monkeypatch):
    expires_at = time.time() + 600
    monkeypatch.setattr(sso, "read_cached_token", lambda username: ("fresh", expires_at))
    monkeypatch.setattr(sso, "store_cached_token", lambda username, token, when: None)
    monkeypatch.setattr(sso, "clear_cached_token", lambda: None)
    monkeypatch.setattr(sso, "_login", lambda username, password: pytest.fail("should not login"))

    assert sso.get_access_token(force=True) == "fresh"


def test_expired_shared_token_triggers_login(monkeypatch):
    monkeypatch.setattr(sso, "read_cached_token", lambda username: ("old", time.time() - 1))
    monkeypatch.setattr(sso, "store_cached_token", lambda username, token, when: None)
    monkeypatch.setattr(sso, "clear_cached_token", lambda: None)
    calls = []
    monkeypatch.setattr(sso, "_login", lambda username, password: calls.append(username) or "new")

    assert sso.get_access_token() == "new"
    assert calls == ["peserta"]


def test_clear_token_cache_drops_memory_and_shared(monkeypatch):
    _no_shared_token(monkeypatch)
    monkeypatch.setattr(sso, "_login", lambda username, password: "tok")
    sso.get_access_token()

    cleared = []
    monkeypatch.setattr(sso, "clear_cached_token", lambda: cleared.append(True))
    sso.clear_token_cache()

    assert sso._token_cache == {}
    assert cleared == [True]
