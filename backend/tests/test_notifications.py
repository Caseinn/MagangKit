"""Tests for the user-facing notification helpers."""

import app.state as state
import app.utils.telegram as telegram


def test_log_notify_also_shows_a_toast(monkeypatch):
    calls = []
    monkeypatch.setattr(telegram, "notify", lambda text: None)
    monkeypatch.setattr(
        telegram.toast,
        "show",
        lambda title, message: calls.append((title, message)) or True,
    )
    telegram.log_notify("halo")
    assert calls == [("Auto Absen", "halo")]


def test_log_notify_strips_log_tag_for_display(monkeypatch):
    calls = []
    monkeypatch.setattr(telegram, "notify", lambda text: calls.append(text))
    monkeypatch.setattr(telegram.toast, "show", lambda title, message: True)
    telegram.log_notify("[OK] Absen terkirim")
    assert calls == ["Absen terkirim"]


def test_log_notify_skips_disabled_toast(monkeypatch):
    state.set_channel("windows", False)
    calls = []
    monkeypatch.setattr(telegram, "notify", lambda text: None)
    monkeypatch.setattr(telegram.toast, "show", lambda title, message: calls.append(title) or True)
    telegram.log_notify("halo")
    assert calls == []


def test_log_notify_skips_disabled_telegram(monkeypatch):
    state.set_channel("telegram", False)
    calls = []
    monkeypatch.setattr(telegram, "notify", lambda text: calls.append(text))
    monkeypatch.setattr(telegram.toast, "show", lambda title, message: True)
    telegram.log_notify("halo")
    assert calls == []
