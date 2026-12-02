"""Pytest fixtures shared by the test suite."""

import types

import pytest

import app.commands as commands
import app.state as state
import app.utils.toast as toast
from app.models.holiday import Holiday
from app.utils.time import today_str
from tests.support import StaticHolidays, at_weekday, build_account, national_holiday


@pytest.fixture(autouse=True)
def temp_state(monkeypatch, tmp_path):
    """Point persisted app state at a temporary file for every test."""
    monkeypatch.setattr(state, "STATE_FILE", tmp_path / "app-state.json")


@pytest.fixture(autouse=True)
def no_toast(monkeypatch):
    """Keep tests from spawning PowerShell to show a toast."""
    monkeypatch.setattr(toast, "_registered", True)
    monkeypatch.setattr(
        toast,
        "_run",
        lambda args, env: types.SimpleNamespace(returncode=0, stderr=""),
    )


@pytest.fixture(autouse=True)
def no_keyring(monkeypatch):
    """Keep tests away from the real OS keyring."""
    monkeypatch.setattr(commands, "get_username", lambda: commands.settings.siapkerja_username)
    monkeypatch.setattr(commands, "get_password", lambda: commands.settings.siapkerja_password)


@pytest.fixture(autouse=True)
def fake_keyring(monkeypatch):
    """Back the Telegram token helpers with a dict instead of the OS keyring."""
    secrets: dict[str, str] = {}

    def _store(value):
        if value:
            secrets["token"] = value
        return True

    monkeypatch.setattr(state, "get_telegram_token", lambda: secrets.get("token", ""))
    monkeypatch.setattr(state, "store_telegram_token", _store)
    monkeypatch.setattr(state, "clear_telegram_token", lambda: secrets.pop("token", None))
    return secrets


@pytest.fixture
def account():
    """Return a realistic account built from the `/users/me` shape."""
    return build_account()


@pytest.fixture
def fill_env(monkeypatch):
    """Return a helper that fills the required settings."""

    def _fill(**overrides):
        values = {
            "siapkerja_username": "user",
            "siapkerja_password": "sandi",
            "activity_log": "aktivitas",
            "lesson_learned": "pelajaran",
            "obstacles": "kendala",
        }
        values.update(overrides)
        for key, value in values.items():
            monkeypatch.setattr(commands.settings, key, value)

    return _fill


@pytest.fixture
def freeze_weekday(monkeypatch):
    """Return a helper that pins the clock to a weekday index."""

    def _freeze(target_index):
        monkeypatch.setattr(commands, "now_wib", lambda: at_weekday(target_index))

    return _freeze


@pytest.fixture
def no_holiday(monkeypatch):
    """Make the holiday lookup always report a workday."""
    monkeypatch.setattr(commands, "holiday_service", lambda: StaticHolidays(None))


@pytest.fixture
def national_holiday_today(monkeypatch):
    """Make the holiday lookup report a national holiday today."""
    monkeypatch.setattr(
        commands,
        "holiday_service",
        lambda: StaticHolidays(Holiday(national_holiday(today_str(), "Maulid Nabi"))),
    )
