"""Attendance tool for MagangHub Monev."""

import argparse
import contextlib
import io
import json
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
]


def _build_parser() -> argparse.ArgumentParser:
    """Build the command-line parser.

    Returns:
        The configured argument parser.
    """
    parser = argparse.ArgumentParser(description="Auto Absen MagangHub")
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


def main() -> None:
    """Run the requested action and exit with its status code."""
    parser = _build_parser()
    args = parser.parse_args()

    state.apply_overrides()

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
