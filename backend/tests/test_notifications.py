"""Tests for the user-facing notification helpers."""

import requests

import app.channels as channels
import app.state as state
import app.utils.telegram as telegram


def test_notify_does_nothing_without_credentials(monkeypatch):
    monkeypatch.setattr(telegram.settings, "telegram_bot_token", "")
    monkeypatch.setattr(telegram.settings, "telegram_chat_id", "")
    calls = []
    monkeypatch.setattr(telegram.requests, "post", lambda *a, **k: calls.append(a))
    telegram.notify("halo")
    assert calls == []


def test_notify_redacts_token_from_logged_error(monkeypatch, tmp_path):
    import app.utils.log as logmod

    token = "123456:AAH-super-secret-token"
    monkeypatch.setattr(telegram.settings, "telegram_bot_token", token)
    monkeypatch.setattr(telegram.settings, "telegram_chat_id", "42")
    monkeypatch.setattr(logmod, "LOG_FILE", tmp_path / "absen.log")

    def _fail(*args, **kwargs):
        raise requests.exceptions.ConnectionError(
            f"Connection refused for https://api.telegram.org/bot{token}/sendMessage"
        )

    monkeypatch.setattr(telegram.requests, "post", _fail)
    telegram.notify("halo")

    content = (tmp_path / "absen.log").read_text(encoding="utf-8")
    assert token not in content
    assert "[REDACTED]" in content


def test_log_notify_also_shows_a_toast(monkeypatch):
    state.set_channel("windows", True)
    calls = []
    monkeypatch.setattr(channels, "_send_telegram", lambda text: True)
    monkeypatch.setattr(
        channels.toast,
        "show",
        lambda title, message: calls.append((title, message)) or True,
    )
    telegram.log_notify("halo")
    assert calls == [("Auto Absen", "halo")]


def test_log_notify_strips_log_tag_for_display(monkeypatch):
    state.set_channel("telegram", True)
    calls = []
    monkeypatch.setattr(channels, "_send_telegram", lambda text: calls.append(text) or True)
    monkeypatch.setattr(channels.toast, "show", lambda title, message: True)
    telegram.log_notify("[OK] Absen terkirim")
    assert calls == ["Absen terkirim"]


def test_log_notify_skips_disabled_toast(monkeypatch):
    state.set_channel("windows", False)
    calls = []
    monkeypatch.setattr(channels, "_send_telegram", lambda text: True)
    monkeypatch.setattr(channels.toast, "show", lambda title, message: calls.append(title) or True)
    telegram.log_notify("halo")
    assert calls == []


def test_log_notify_skips_disabled_telegram(monkeypatch):
    state.set_channel("telegram", False)
    calls = []
    monkeypatch.setattr(channels, "_send_telegram", lambda text: calls.append(text) or True)
    monkeypatch.setattr(channels.toast, "show", lambda title, message: True)
    telegram.log_notify("halo")
    assert calls == []


def test_ntfy_configured_requires_server_and_topic(monkeypatch):
    monkeypatch.setattr(state.settings, "ntfy_server", "https://ntfy.sh")
    state.set_ntfy("https://ntfy.sh", "")
    assert not channels._ntfy_configured()
    state.set_ntfy("https://ntfy.sh", "contoh-topik")
    assert channels._ntfy_configured()


def test_send_ntfy_posts_to_server_and_topic(monkeypatch):
    state.set_ntfy("https://ntfy.sh", "contoh-topik")
    seen = {}

    def _post(url, data, timeout):
        seen["url"] = url
        seen["body"] = data
        return type("Response", (), {"ok": True, "status_code": 200})()

    monkeypatch.setattr(channels.requests, "post", _post)
    assert channels._send_ntfy("halo") is True
    assert seen["url"] == "https://ntfy.sh/contoh-topik"
    assert seen["body"] == b"halo"


def test_send_ntfy_log_hides_topic_on_error(monkeypatch, tmp_path):
    import app.utils.log as logmod

    monkeypatch.setattr(logmod, "LOG_FILE", tmp_path / "absen.log")
    state.set_ntfy("https://ntfy.sh", "topik-rahasia")

    def _fail(url, data, timeout):
        raise requests.exceptions.ConnectionError(f"Connection refused for {url}")

    monkeypatch.setattr(channels.requests, "post", _fail)
    assert channels._send_ntfy("halo") is False
    content = (tmp_path / "absen.log").read_text(encoding="utf-8")
    assert "topik-rahasia" not in content
