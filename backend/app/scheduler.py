"""Windows Task Scheduler integration for the attendance and reminder tasks.

The app is a desktop tool for a single logged-on user, so every task is
registered in the current user's session rather than system-wide. All calls
shell out to ``schtasks`` so no third-party dependency is required.
"""

import subprocess

from app.config import PROJECT_DIR

ATTENDANCE_TASK = "AutoAbsenAttendance"


def _run(args: list[str]) -> subprocess.CompletedProcess:
    """Run a command and capture its output without raising.

    Args:
        args: Command and arguments to run.

    Returns:
        The completed process, whether or not it succeeded.
    """
    return subprocess.run(
        args,
        capture_output=True,
        text=True,
        check=False,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )


def _task_path() -> str:
    """Return the command that runs the engine entry point.

    Returns:
        A quoted path to ``main.py`` under the project directory.
    """
    return f'"{PROJECT_DIR / "main.py"}"'


def _register(name: str, action: str, schedule_time: str) -> None:
    """Register or replace a daily task at a fixed time.

    Args:
        name: Task name.
        action: Engine action the task should run.
        schedule_time: Daily start time in ``HH:MM`` format.

    Raises:
        OSError: When ``schtasks`` cannot register the task.
    """
    command = f"{_task_path()} {action}"
    result = _run(
        [
            "schtasks",
            "/Create",
            "/TN",
            name,
            "/TR",
            command,
            "/SC",
            "DAILY",
            "/ST",
            schedule_time,
            "/F",
        ]
    )
    if result.returncode != 0:
        raise OSError(result.stderr.strip() or "Gagal mendaftarkan tugas scheduler")


def _query(name: str) -> bool:
    """Report whether a task is registered.

    Args:
        name: Task name.

    Returns:
        ``True`` when ``schtasks`` can read the task.
    """
    return _run(["schtasks", "/Query", "/TN", name]).returncode == 0


def _remove(name: str) -> None:
    """Remove a task, ignoring the case where it is already absent.

    Args:
        name: Task name.
    """
    _run(["schtasks", "/Delete", "/TN", name, "/F"])


def register_attendance(clock_in_time: str) -> None:
    """Register the daily attendance task at the clock-in time.

    Args:
        clock_in_time: Clock-in time in ``HH:MM`` format.

    Raises:
        OSError: When the task cannot be registered.
    """
    _register(ATTENDANCE_TASK, "absen", clock_in_time)


def attendance_registered() -> bool:
    """Report whether the attendance task is registered.

    Returns:
        ``True`` when the task exists.
    """
    return _query(ATTENDANCE_TASK)


def remove_attendance() -> None:
    """Remove the attendance task if present."""
    _remove(ATTENDANCE_TASK)


def scheduler_state(registered: bool | None = None) -> str:
    """Return the app scheduler state for the attendance task.

    Args:
        registered: A precomputed registration check. When omitted, the task is
            queried, so a caller that already knows the answer avoids a second
            lookup.

    Returns:
        ``"active"`` when the task is registered, otherwise ``"missing"``.
    """
    active = attendance_registered() if registered is None else registered
    return "active" if active else "missing"
