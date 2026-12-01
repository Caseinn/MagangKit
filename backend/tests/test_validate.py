"""Tests for configuration validation."""

import app.commands as commands


def test_validate_env_accepts_keyring_credentials(fill_env, monkeypatch):
    """Credentials stored only in the keyring satisfy validation."""
    fill_env(siapkerja_username="", siapkerja_password="")
    monkeypatch.setattr(commands, "get_username", lambda: "user")
    monkeypatch.setattr(commands, "get_password", lambda: "sandi")

    assert commands.validate_env() is True


def test_validate_env_reports_missing_credentials(fill_env, monkeypatch, capsys):
    """Missing credentials fail validation and name the keys."""
    fill_env(siapkerja_username="", siapkerja_password="")
    monkeypatch.setattr(commands, "get_username", lambda: "")
    monkeypatch.setattr(commands, "get_password", lambda: "")

    assert commands.validate_env() is False
    assert "SIAPKERJA_USERNAME" in capsys.readouterr().out
