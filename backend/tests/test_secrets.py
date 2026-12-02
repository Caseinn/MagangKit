"""Tests for keyring-backed secrets and user-restricted runtime files."""

import json

import app.state as state
import app.utils.permissions as permissions


def test_telegram_token_is_not_written_to_state_file(tmp_path, monkeypatch):
    monkeypatch.setattr(state, "STATE_FILE", tmp_path / "app-state.json")
    state.set_telegram("123456:SECRET", "999")

    raw = (tmp_path / "app-state.json").read_text(encoding="utf-8")
    assert "SECRET" not in raw
    assert "bot_token" not in raw
    assert json.loads(raw)["telegram"] == {"chat_id": "999"}
    assert state.get_telegram()["bot_token"] == "123456:SECRET"


def test_blank_token_keeps_stored_secret(tmp_path, monkeypatch):
    monkeypatch.setattr(state, "STATE_FILE", tmp_path / "app-state.json")
    state.set_telegram("keepme:XYZ", "1")
    state.set_telegram("", "2")

    assert state.get_telegram() == {"bot_token": "keepme:XYZ", "chat_id": "2"}


def test_legacy_token_in_state_file_is_scrubbed(tmp_path, monkeypatch):
    path = tmp_path / "app-state.json"
    path.write_text(
        json.dumps({"telegram": {"bot_token": "old:TOKEN", "chat_id": "5"}}),
        encoding="utf-8",
    )
    monkeypatch.setattr(state, "STATE_FILE", path)
    state.set_telegram("", "6")

    raw = path.read_text(encoding="utf-8")
    assert "old:TOKEN" not in raw


def test_legacy_token_is_migrated_into_keyring(tmp_path, monkeypatch):
    path = tmp_path / "app-state.json"
    path.write_text(
        json.dumps({"telegram": {"bot_token": "old:TOKEN", "chat_id": "5"}}),
        encoding="utf-8",
    )
    monkeypatch.setattr(state, "STATE_FILE", path)

    assert state.get_telegram()["bot_token"] == "old:TOKEN"
    assert state.get_telegram()["chat_id"] == "5"


def test_clear_telegram_token_removes_secret(tmp_path, monkeypatch):
    monkeypatch.setattr(state, "STATE_FILE", tmp_path / "app-state.json")
    state.set_telegram("gone:TOKEN", "1")
    state.clear_telegram()

    assert state.get_telegram()["bot_token"] == ""
    assert state.get_telegram()["chat_id"] == ""


def test_apply_overrides_reads_token_from_keyring(tmp_path, monkeypatch):
    monkeypatch.setattr(state, "STATE_FILE", tmp_path / "app-state.json")
    state.set_telegram("fromkey:ring", "7")
    monkeypatch.setattr(state.settings, "telegram_bot_token", "fromenv")

    state.apply_overrides()

    assert state.settings.telegram_bot_token == "fromkey:ring"
    assert state.settings.telegram_chat_id == "7"


def test_telegram_token_falls_back_to_env(monkeypatch):
    import app.auth.credentials as credentials

    monkeypatch.setattr(credentials, "_read", lambda key, service=credentials.SERVICE_NAME: "")
    monkeypatch.setattr(credentials.settings, "telegram_bot_token", "fromenv")

    assert credentials.get_telegram_token() == "fromenv"


def test_restrict_skips_a_missing_file(tmp_path):
    assert permissions.restrict_to_current_user(tmp_path / "absent") is False


def test_restrict_applies_once_per_path(tmp_path, monkeypatch):
    target = tmp_path / "secret.txt"
    target.write_text("x", encoding="utf-8")
    calls = []
    monkeypatch.setattr(permissions, "_apply", lambda path: calls.append(path) or True)
    monkeypatch.setattr(permissions, "_restricted", set())

    assert permissions.restrict_to_current_user(target) is True
    assert permissions.restrict_to_current_user(target) is True
    assert calls == [target]
