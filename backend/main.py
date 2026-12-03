"""Attendance tool for MagangHub Monev."""

import argparse
import contextlib
import io
import json
import os
import sys
from pathlib import Path

import requests

from app import actions, state
from app.commands import (
    cmd_absen,
    cmd_calendar,
    cmd_curriculum,
    cmd_dashboard,
    cmd_doctor,
    cmd_dry_run,
    cmd_history,
    cmd_me,
    cmd_remind,
    cmd_reports,
    cmd_status,
    cmd_stipend,
)
from app.models.attendance import AttendanceService
from app.utils.errors import user_error_text
from app.utils.log import log
from app.utils.net import net_msg, with_retry
from app.utils.telegram import log_notify

ACTIONS = [
    "absen",
    "status",
    "history",
    "calendar",
    "dashboard",
    "remind",
    "me",
    "curriculum",
    "reports",
    "stipend",
    "doctor",
    "api",
    "worker",
    "app",
]


def _build_parser() -> argparse.ArgumentParser:
    """Build the command-line parser.

    Returns:
        The configured argument parser.
    """
    parser = argparse.ArgumentParser(description="MagangKit")
    parser.add_argument("action", choices=ACTIONS, help="Action to run")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Print the attendance payload without sending it",
    )
    parser.add_argument(
        "--days",
        type=int,
        default=None,
        help="How many days back status or history reports",
    )
    parser.add_argument(
        "--period",
        default="",
        help="Period start date for stipend, in YYYY-MM-DD format",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Emit machine-readable JSON",
    )
    parser.add_argument(
        "--texts-file",
        default="",
        help="Path to a JSON file holding the daily log text for a manual absen",
    )
    parser.add_argument(
        "--api-action",
        default="",
        help="App action name when the action is 'api'",
    )
    parser.add_argument(
        "--input",
        default="",
        help="JSON request body for an app action",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=0,
        help="Port for the desktop app, or 0 to pick a free one",
    )
    parser.add_argument(
        "--port-file",
        default="",
        help="Path that receives the desktop app's bound port as JSON",
    )
    return parser


def _read_texts(path: str) -> dict[str, str]:
    """Read the daily log text for a manual submission.

    Args:
        path: Path to a JSON file with ``activity_log``, ``lesson_learned``,
            and ``obstacles`` keys.

    Returns:
        The daily log text keyed by field name.

    Raises:
        ValueError: When the file is missing or does not hold a JSON object.
    """
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
    except OSError as exc:
        raise ValueError(f"File teks tidak terbaca: {exc}") from exc
    except json.JSONDecodeError as exc:
        raise ValueError(f"File teks bukan JSON yang valid: {exc}") from exc
    if not isinstance(data, dict):
        raise ValueError("File teks harus berisi objek JSON")
    return {str(key): str(value) for key, value in data.items()}


def _run_online(args: argparse.Namespace, svc: AttendanceService) -> int:
    """Dispatch an action that needs an authenticated service.

    Args:
        args: Parsed arguments.
        svc: Authenticated attendance service.

    Returns:
        Exit code.
    """
    if args.action == "absen":
        texts = None
        if args.texts_file:
            try:
                texts = _read_texts(args.texts_file)
            except ValueError as exc:
                log_notify(f"[FAIL] {exc}")
                return 1
        return cmd_absen(svc, texts=texts)
    if args.action == "remind":
        return cmd_remind(svc)
    if args.action == "me":
        return cmd_me(svc, as_json=args.json)
    if args.action == "curriculum":
        return cmd_curriculum(svc, as_json=args.json)
    if args.action == "reports":
        return cmd_reports(svc, as_json=args.json)
    if args.action == "stipend":
        return cmd_stipend(svc, period=args.period, as_json=args.json)
    if args.action == "history":
        return cmd_history(svc, days=args.days or 30, as_json=args.json)
    if args.action == "calendar":
        return cmd_calendar(svc, period=args.period, as_json=args.json)
    if args.action == "dashboard":
        return cmd_dashboard(svc, as_json=args.json)
    return cmd_status(svc, days=args.days or 1)


def _run_api(action: str, raw_input: str) -> int:
    """Run an app action and print its JSON payload.

    Args:
        action: Action name the app requested.
        raw_input: JSON request body, or an empty string.

    Returns:
        ``0`` on success, ``1`` when the action or its input is invalid.
    """
    try:
        payload = json.loads(raw_input) if raw_input.strip() else {}
    except json.JSONDecodeError as exc:
        print(json.dumps({"error": f"Input bukan JSON yang valid: {exc}"}))
        return 1
    if not isinstance(payload, dict):
        print(json.dumps({"error": "Input harus berupa objek JSON"}))
        return 1
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            result = actions.dispatch(action, payload)
    except Exception as exc:
        print(json.dumps({"error": user_error_text(exc)}))
        return 1
    print(json.dumps(result, ensure_ascii=False, default=str))
    return 0


def _last_json(text: str):
    """Return the last JSON value printed in ``text``, or None.

    Args:
        text: Captured stdout that may hold log lines around a JSON payload.

    Returns:
        The last JSON value that parses from some start position, or None.
    """
    starts = [index for index, char in enumerate(text) if char in "{["]
    for index in reversed(starts):
        try:
            return json.loads(text[index:])
        except json.JSONDecodeError:
            continue
    return None


def _dispatch_read(svc: AttendanceService, action: str, extra: list[str], payload: dict) -> int:
    """Run a reading command that prints its JSON payload.

    Args:
        svc: Authenticated attendance service.
        action: Reading action name.
        extra: Extra CLI arguments such as ``--period``.
        payload: Request body carried by the worker protocol.

    Returns:
        The command's exit code.

    Raises:
        ValueError: When the action has no reading command.
    """
    period = ""
    if "--period" in extra:
        index = extra.index("--period")
        if index + 1 < len(extra):
            period = extra[index + 1]
    if action == "dashboard":
        return cmd_dashboard(svc, as_json=True)
    if action == "calendar":
        return cmd_calendar(svc, period=period, as_json=True)
    if action == "curriculum":
        return cmd_curriculum(svc, as_json=True)
    if action == "me":
        return cmd_me(svc, as_json=True)
    if action == "reports":
        return cmd_reports(svc, as_json=True)
    if action == "stipend":
        return cmd_stipend(svc, period=period, as_json=True)
    if action == "history":
        return cmd_history(svc, days=int(payload.get("days") or 30), as_json=True)
    raise ValueError(f"Aksi baca tidak dikenal: {action}")


def _worker_response(request: dict, svc: AttendanceService) -> dict:
    """Run one worker request and return the protocol response.

    Args:
        request: Parsed request with ``kind``, ``action``, and optional
            ``payload`` and ``extra``.
        svc: Attendance service reused across requests.

    Returns:
        ``{"ok": True, "value": ...}`` on success or ``{"ok": False,
        "error": ...}`` on failure.
    """
    kind = request.get("kind")
    action = str(request.get("action") or "")
    payload = request.get("payload") or {}
    if not isinstance(payload, dict):
        return {"ok": False, "error": "Payload harus berupa objek JSON"}
    try:
        if kind == "api":
            with contextlib.redirect_stdout(io.StringIO()):
                value = actions.dispatch(action, payload)
            return {"ok": True, "value": value}
        if kind == "read":
            with contextlib.redirect_stdout(io.StringIO()) as buffer:
                svc.login()
                code = _dispatch_read(svc, action, list(request.get("extra") or []), payload)
            value = _last_json(buffer.getvalue())
            if code != 0 or value is None:
                return {"ok": False, "error": "Engine gagal membaca data"}
            return {"ok": True, "value": value}
        return {"ok": False, "error": f"Jenis permintaan tidak dikenal: {kind}"}
    except Exception as exc:
        return {"ok": False, "error": user_error_text(exc)}


def _worker_stream(current, fd: int, mode: str, buffering: int = -1):
    """Return a worker protocol stream that is safe to use.

    A windowed frozen build has no console, so ``sys.stdin`` and ``sys.stdout``
    may be missing even though the parent process gives the worker pipes. Falling
    back to the pipe descriptor keeps the protocol working there.

    Args:
        current: The interpreter stream, or ``None`` in a windowed build.
        fd: Standard descriptor the parent connected to the worker.
        mode: ``"r"`` for requests or ``"w"`` for replies.
        buffering: Buffering mode passed to ``os.fdopen``.

    Returns:
        A text stream, or ``None`` when the descriptor is unavailable.
    """
    if current is not None:
        return current
    try:
        return os.fdopen(fd, mode, encoding="utf-8", buffering=buffering)
    except OSError:
        return None


def _run_worker() -> None:
    """Serve engine requests from stdin as JSON lines until stdin closes.

    The process stays alive so interpreter startup, imports, and the SSO login
    are paid once per app session instead of once per request. Each line is one
    request; each response is one line on stdout.

    The standard streams of a windowed frozen build are unreliable, so a broken
    pipe is treated as the parent ending the session instead of propagating an
    unhandled exception into the bootloader's error dialog.
    """
    svc = AttendanceService()
    real_stdin = _worker_stream(sys.stdin, 0, "r")
    real_stdout = _worker_stream(sys.stdout, 1, "w", buffering=1)
    if real_stdin is None or real_stdout is None:
        return
    try:
        for line in real_stdin:
            line = line.strip()
            if not line:
                continue
            try:
                request = json.loads(line)
            except json.JSONDecodeError as exc:
                response = {"ok": False, "error": f"Permintaan bukan JSON: {exc}"}
            else:
                response = _worker_response(request, svc)
            real_stdout.write(json.dumps(response, ensure_ascii=False, default=str) + "\n")
            real_stdout.flush()
    except OSError:
        return


def main() -> None:
    """Run the requested action and exit with its status code."""
    parser = _build_parser()
    args = parser.parse_args()

    state.apply_overrides()

    if args.action == "worker":
        _run_worker()
        return

    if args.action == "app":
        from server.desktop import run as run_desktop

        sys.exit(run_desktop(port=args.port, port_file=args.port_file))

    if args.action == "doctor":
        sys.exit(cmd_doctor())

    if args.action == "api":
        sys.exit(_run_api(args.api_action, args.input))

    if args.dry_run:
        if args.action != "absen":
            parser.error("--dry-run only applies to the absen action")
        sys.exit(cmd_dry_run())

    if args.days is not None and args.days < 1:
        parser.error("--days must be at least 1")

    try:
        svc = AttendanceService()
        with_retry("Login", svc.login)
    except (requests.exceptions.ConnectionError, requests.exceptions.Timeout) as exc:
        log_notify(net_msg(exc))
        sys.exit(1)
    except Exception as exc:
        log_notify(f"[FAIL] {user_error_text(exc)}")
        sys.exit(1)
    if not args.json:
        log("[OK] Login berhasil")

    sys.exit(_run_online(args, svc))


if __name__ == "__main__":
    main()
