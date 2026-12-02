"""Tests for the server-to-engine worker bridge."""

import types

from server import engine


def test_worker_forces_utf8_io(monkeypatch):
    captured: dict = {}

    class FakePopen:
        def __init__(self, args, **kwargs):
            captured["args"] = args
            captured["kwargs"] = kwargs
            self.stdout = None
            self.stdin = None

    monkeypatch.setattr(engine.subprocess, "Popen", FakePopen)
    monkeypatch.setattr(
        engine.threading,
        "Thread",
        lambda *args, **kwargs: types.SimpleNamespace(start=lambda: None),
    )

    engine._Worker()._start()

    assert captured["args"][:3] == [engine.sys.executable, "-X", "utf8"]
    assert captured["kwargs"]["encoding"] == "utf-8"
    assert captured["kwargs"]["env"]["PYTHONIOENCODING"] == "utf-8"


def test_worker_command_runs_script_in_development(monkeypatch):
    monkeypatch.setattr(engine, "_is_frozen", lambda: False)

    assert engine._worker_command() == [
        engine.sys.executable,
        "-X",
        "utf8",
        str(engine.MAIN_SCRIPT),
        "worker",
    ]


def test_worker_command_reenters_executable_when_frozen(monkeypatch):
    monkeypatch.setattr(engine, "_is_frozen", lambda: True)
    monkeypatch.setattr(engine.sys, "executable", "C:/App/MagangKit.exe")

    assert engine._worker_command() == ["C:/App/MagangKit.exe", "worker"]
