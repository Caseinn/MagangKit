"""Tests for the logging helper."""

import re
from pathlib import Path

import app.utils.log as logmod


def test_log_writes_to_console_and_file(tmp_path, monkeypatch, capsys):
    monkeypatch.setattr(logmod, "LOG_FILE", tmp_path / "test.log")
    logmod.log("[OK] Tes tulis")
    assert "[OK] Tes tulis" in capsys.readouterr().out
    content = (tmp_path / "test.log").read_text(encoding="utf-8")
    assert "[OK] Tes tulis" in content
    assert re.match(r"\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}", content)


def test_log_never_raises(monkeypatch, capsys):
    monkeypatch.setattr(logmod, "LOG_FILE", Path("/jalur-tidak-ada-xyz/test.log"))
    logmod.log("[OK] Tes aman")
    assert "[OK] Tes aman" in capsys.readouterr().out
