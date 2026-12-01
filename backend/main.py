"""Attendance tool for MagangHub Monev."""

import argparse
import sys

import requests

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
]


def _build_parser() -> argparse.ArgumentParser:
    """Build the command-line parser."""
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
    return parser


def _run_online(args: argparse.Namespace, svc: AttendanceService) -> int:
    """Dispatch an action that needs an authenticated service.

    Args:
        args: Parsed arguments.
        svc: Authenticated attendance service.

    Returns:
        Exit code.
    """
    if args.action == "absen":
        return cmd_absen(svc)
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


def main() -> None:
    """Run the requested action and exit with its status code."""
    parser = _build_parser()
    args = parser.parse_args()

    if args.action == "doctor":
        sys.exit(cmd_doctor())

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
        log_notify(f"[FAIL] {exc}")
        sys.exit(1)
    log("[OK] Login berhasil")

    sys.exit(_run_online(args, svc))


if __name__ == "__main__":
    main()
