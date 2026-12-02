"""Tests for the OS scheduler task management."""

import types
from pathlib import Path

import app.scheduler as scheduler


class _Result:
    """A minimal completed-process stand-in."""

    def __init__(self, stdout: str, returncode: int = 0):
        self.stdout = stdout
        self.returncode = returncode


def test_reminder_task_name_includes_time():
    assert scheduler._reminder_task("08:05") == "MagangKitReminder-0805"


def test_reminder_state_active_when_all_registered(monkeypatch):
    monkeypatch.setattr(scheduler, "_query", lambda name: True)
    assert scheduler.reminder_state(["08:00", "12:00"]) == "active"


def test_reminder_state_drift_when_partially_registered(monkeypatch):
    monkeypatch.setattr(scheduler, "_query", lambda name: name.endswith("0800"))
    assert scheduler.reminder_state(["08:00", "12:00"]) == "drift"


def test_reminder_state_missing_without_times(monkeypatch):
    assert scheduler.reminder_state([]) == "missing"


def test_reminder_state_missing_without_tasks(monkeypatch):
    monkeypatch.setattr(scheduler, "_query", lambda name: False)
    assert scheduler.reminder_state(["08:00"]) == "missing"


def test_register_reminders_removes_stale_times(monkeypatch):
    removed = []
    registered = []
    monkeypatch.setattr(scheduler, "_remove", lambda name: removed.append(name))
    monkeypatch.setattr(
        scheduler,
        "_register",
        lambda name, action, at: registered.append((name, action, at)),
    )
    scheduler.register_reminders(["09:00"], previous=["08:00"])
    assert removed == ["MagangKitReminder-0800"]
    assert registered == [("MagangKitReminder-0900", "remind", "09:00")]


def test_attendance_info_reads_task_metadata(monkeypatch):
    stdout = (
        '[{"name":"MagangKitAttendance",'
        '"last_run_at":"2026-12-02T16:00:00.0000000+07:00",'
        '"last_result":0,'
        '"next_run_at":"2026-12-03T16:00:00.0000000+07:00"}]'
    )
    monkeypatch.setattr(scheduler, "_run", lambda args: _Result(stdout))
    info = scheduler.attendance_info()
    assert info["last_run_at"] == "2026-12-02T16:00:00.0000000+07:00"
    assert info["last_result"] == 0
    assert info["next_run_at"] == "2026-12-03T16:00:00.0000000+07:00"


def test_reminder_info_accepts_single_task(monkeypatch):
    stdout = (
        '{"name":"MagangKitReminder-0800",'
        '"last_run_at":"2026-12-02T08:00:00.0000000+07:00",'
        '"last_result":0,'
        '"next_run_at":"2026-12-03T08:00:00.0000000+07:00"}'
    )
    monkeypatch.setattr(scheduler, "_run", lambda args: _Result(stdout))
    info = scheduler.reminder_info(["08:00"])
    assert info["last_run_at"] == "2026-12-02T08:00:00.0000000+07:00"
    assert info["last_result"] == 0


def test_attendance_info_returns_none_without_task(monkeypatch):
    monkeypatch.setattr(scheduler, "_run", lambda args: _Result(""))
    assert scheduler.attendance_info() == {
        "last_result": None,
        "last_run_at": None,
        "next_run_at": None,
    }


def test_task_command_runs_main_script_in_development(monkeypatch):
    monkeypatch.setattr(scheduler, "is_frozen", lambda: False)
    monkeypatch.setattr(scheduler, "resource_dir", lambda: Path("C:/repo/backend"))

    command = scheduler._task_command("absen")

    assert "-X utf8" in command
    assert "C:/repo/backend/main.py" in command.replace("\\", "/")
    assert command.endswith("absen")


def test_task_command_runs_executable_when_frozen(monkeypatch):
    monkeypatch.setattr(scheduler, "is_frozen", lambda: True)
    monkeypatch.setattr(scheduler, "sys", types.SimpleNamespace(executable="C:/App/MagangKit.exe"))

    assert scheduler._task_command("remind") == '"C:/App/MagangKit.exe" remind'
