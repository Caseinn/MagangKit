"""Windows Task Scheduler integration for the attendance and reminder tasks.

The app is a desktop tool for a single logged-on user, so every task is
registered in the current user's session rather than system-wide. All calls
shell out to ``schtasks`` so no third-party dependency is required.
"""

import json
import subprocess
import sys

from app.paths import is_frozen, resource_dir

ATTENDANCE_TASK = "MagangKitAttendance"
REMINDER_TASK_PREFIX = "MagangKitReminder"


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


def _task_command(action: str) -> str:
    """Return the command line a scheduled task runs for an engine action.

    A frozen build runs the installed executable directly, while development
    runs the interpreter against ``main.py`` so both layouts register a task
    that actually starts the engine.

    Args:
        action: Engine action such as ``absen`` or ``remind``.

    Returns:
        A quoted command line that starts the engine and runs ``action``.
    """
    if is_frozen():
        return f'"{sys.executable}" {action}'
    entry = resource_dir() / "main.py"
    return f'"{sys.executable}" -X utf8 "{entry}" {action}'


def _register(name: str, action: str, schedule_time: str) -> None:
    """Register or replace a daily task at a fixed time.

    Args:
        name: Task name.
        action: Engine action the task should run.
        schedule_time: Daily start time in ``HH:MM`` format.

    Raises:
        OSError: When ``schtasks`` cannot register the task.
    """
    command = _task_command(action)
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


def _reminder_task(time: str) -> str:
    """Return the task name for one reminder time.

    Args:
        time: Clock time in ``HH:MM`` format.

    Returns:
        A stable task name that includes the time.
    """
    return f"{REMINDER_TASK_PREFIX}-{time.replace(':', '')}"


def register_reminders(times: list[str], previous: list[str] | None = None) -> None:
    """Register one daily task per reminder time.

    Args:
        times: Reminder times in ``HH:MM`` format.
        previous: The times registered before this update. Tasks for times that
            are gone are removed so the OS schedule matches the app.

    Raises:
        OSError: When a task cannot be registered.
    """
    for time in previous or []:
        if time not in times:
            _remove(_reminder_task(time))
    for time in times:
        _register(_reminder_task(time), "remind", time)


def remove_reminders(times: list[str]) -> None:
    """Remove the task registered for each reminder time.

    Args:
        times: Reminder times in ``HH:MM`` format.
    """
    for time in times:
        _remove(_reminder_task(time))


def reminders_registered(times: list[str]) -> bool:
    """Report whether any reminder task is registered.

    Args:
        times: Reminder times in ``HH:MM`` format.

    Returns:
        ``True`` when at least one task exists, so a times update should
        reconcile the OS schedule.
    """
    return any(_query(_reminder_task(time)) for time in times)


def reminder_state(times: list[str]) -> str:
    """Return the scheduler state for the reminder tasks.

    Args:
        times: Reminder times in ``HH:MM`` format.

    Returns:
        ``"active"`` when every time has a task, ``"drift"`` when only some do,
        and ``"missing"`` when none do.
    """
    if not times:
        return "missing"
    registered = [_query(_reminder_task(time)) for time in times]
    if all(registered):
        return "active"
    return "drift" if any(registered) else "missing"


def _task_infos(names: list[str]) -> dict[str, dict]:
    """Return the OS run metadata for scheduled tasks.

    Windows stores the last run time, the last exit code, and the next run time.
    The exit code is what separates "the task fired" from "the task fired and
    succeeded", which the app cannot learn from its own run history alone.

    Args:
        names: Task names to read.

    Returns:
        A mapping of task name to ``last_run_at``, ``last_result``, and
        ``next_run_at``. Tasks that cannot be read are omitted.
    """
    if not names:
        return {}
    quoted = ", ".join(f"'{name}'" for name in names)
    script = (
        f"$out = foreach ($n in @({quoted})) {{ "
        "$i = Get-ScheduledTaskInfo -TaskName $n -ErrorAction SilentlyContinue; "
        "if ($i) { [pscustomobject]@{ "
        "name = $n; "
        "last_run_at = if ($i.LastRunTime.Year -lt 1900) { $null } "
        "else { $i.LastRunTime.ToString('o') }; "
        "last_result = [int]$i.LastTaskResult; "
        "next_run_at = if ($i.NextRunTime) { $i.NextRunTime.ToString('o') } else { $null } "
        "} } }; "
        "$out | ConvertTo-Json -Compress"
    )
    result = _run(["powershell", "-NoProfile", "-NonInteractive", "-Command", script])
    if result.returncode != 0 or not result.stdout.strip():
        return {}
    try:
        data = json.loads(result.stdout)
    except (json.JSONDecodeError, TypeError):
        return {}
    if isinstance(data, dict):
        data = [data]
    return {item["name"]: item for item in data if isinstance(item, dict) and "name" in item}


def attendance_info() -> dict:
    """Return the attendance task's OS run metadata.

    Returns:
        The last run time, the last exit code, and the next run time. Unknown
        values are None.
    """
    info = _task_infos([ATTENDANCE_TASK]).get(ATTENDANCE_TASK, {})
    return {
        "last_run_at": info.get("last_run_at"),
        "last_result": info.get("last_result"),
        "next_run_at": info.get("next_run_at"),
    }


def reminder_info(times: list[str]) -> dict:
    """Return aggregate OS run metadata for the reminder tasks.

    Args:
        times: Reminder times in ``HH:MM`` format.

    Returns:
        The most recent last run and its exit code, plus the soonest next run
        across the reminder tasks.
    """
    infos = list(_task_infos([_reminder_task(time) for time in times]).values())
    latest = max(infos, key=lambda info: info.get("last_run_at") or "", default=None)
    next_runs = [info["next_run_at"] for info in infos if info.get("next_run_at")]
    return {
        "last_run_at": latest.get("last_run_at") if latest else None,
        "last_result": latest.get("last_result") if latest else None,
        "next_run_at": min(next_runs) if next_runs else None,
    }
