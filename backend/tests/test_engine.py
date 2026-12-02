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
