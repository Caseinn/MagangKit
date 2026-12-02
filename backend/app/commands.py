"""Command handlers for attendance, history, development, and diagnostics."""

import json
from datetime import date as Date
from datetime import timedelta

from app import scheduler, state
from app.auth.credentials import get_password, get_username
from app.config import settings
from app.models.attendance import (
    Account,
    AttendanceService,
    current_period,
    internship_periods,
)
from app.models.development import DevelopmentService
from app.models.holiday import Holiday, HolidayService
from app.utils.errors import user_error_text
from app.utils.log import log
from app.utils.net import network_guard, with_retry
from app.utils.telegram import log_notify, notify
from app.utils.time import date_str, now_wib, parse_time, today_str

DAY_ALIAS = {
    "senin": 0,
    "monday": 0,
    "selasa": 1,
    "tuesday": 1,
    "rabu": 2,
    "wednesday": 2,
    "kamis": 3,
    "thursday": 3,
    "jumat": 4,
    "friday": 4,
    "sabtu": 5,
    "saturday": 5,
    "minggu": 6,
    "sunday": 6,
}

STATE_LABEL = {
    "PRESENT": "Hadir",
    "ON_LEAVE": "Izin",
    "APPROVED": "Disetujui",
    "SUBMITTED": "Menunggu",
    "PAYMENT_DUE": "Siap dibayar",
}

NO_PERIOD_MESSAGE = "[FAIL] Periode magang tidak ditemukan pada profil."
ALREADY_ABSEN_MESSAGE = "[OK] Sudah absen hari ini."

HISTORY_NOTE = {
    "leave": "Izin",
    "off_day": "Libur",
    "present": "Hadir",
    "absent": "Tidak Hadir",
    "not_yet": "Belum absen",
    "future": "Akan datang",
}


def _mark_attendance(status: str) -> None:
    """Record the outcome of an attendance run.

    Args:
        status: Run status such as ``sent``, ``skipped``, or ``failed``.
    """
    state.set_attendance_run(now_wib().isoformat(), status)


def _mark_reminder(status: str) -> None:
    """Record the outcome of a reminder run.

    Args:
        status: Run status such as ``sent``, ``skipped``, or ``failed``.
    """
    state.set_reminder_run(now_wib().isoformat(), status)


def _day_index(name: str) -> int | None:
    """Return the weekday index for a day name, accepting Indonesian or English.

    The server reports off days in English (``"SATURDAY"``) while the Portal
    and most conversations use Indonesian, so both spellings map to the same
    weekday.

    Args:
        name: Day name from the account profile.

    Returns:
        Weekday index with Monday as 0, or None when the name is unknown.
    """
    return DAY_ALIAS.get(name.strip().casefold())


def _label(value: str) -> str:
    """Return a display label for an API status value.

    Args:
        value: Raw status from the API.

    Returns:
        Human-readable label, falling back to the raw value.
    """
    return STATE_LABEL.get(value, value)


def _matches_off_day(index: int, account: Account) -> bool:
    """Report whether a weekday index appears in the account off days.

    Args:
        index: Weekday index with Monday as 0.
        account: Profile carrying the server-defined workweek.

    Returns:
        ``True`` when the weekday is one of the account off days.
    """
    return any(_day_index(name) == index for name in account.off_days)


def is_off_day(account: Account) -> bool:
    """Report whether today is one of the account's off days.

    Args:
        account: Profile carrying the server-defined workweek.

    Returns:
        ``True`` when today's weekday appears in the account off days.
    """
    return _matches_off_day(now_wib().weekday(), account)


def invalid_reminder_times() -> list[str]:
    """Return ``REMINDER_TIMES`` entries that are not valid ``HH:MM``.

    Returns:
        The invalid entries, or an empty list when every entry parses.
    """
    bad = []
    for raw in settings.reminder_times.split(","):
        value = raw.strip()
        if value and parse_time(value) is None:
            bad.append(value)
    return bad


def holiday_service() -> HolidayService:
    """Return a holiday service.

    Returns:
        A new service that fetches and caches the holiday calendar.
    """
    return HolidayService()


def find_holiday(holidays: HolidayService, date: str, province_code: str = "") -> Holiday | None:
    """Return the holiday on a date, or None. Never raises.

    A holiday calendar is a convenience, not a requirement, so a failure to
    reach the API is logged and attendance still proceeds.

    Args:
        holidays: Holiday service.
        date: Date in ``YYYY-MM-DD`` format.
        province_code: Province code used to match regional holidays.

    Returns:
        The applicable holiday, or None.
    """
    try:
        return holidays.find(date, province_code)
    except Exception as exc:
        log(f"[WARN] Daftar libur tidak terbaca, absen tetap jalan: {user_error_text(exc)}")
        return None


def skip_reason(account: Account) -> str | None:
    """Return why today is skipped, or None when today is a workday.

    Args:
        account: Profile carrying the off days and province code.

    Returns:
        The skip reason, or None.
    """
    if is_off_day(account):
        return "Hari ini libur"
    holiday = find_holiday(holiday_service(), today_str(), account.province_code)
    if holiday:
        return f"Libur {holiday.name} ({holiday.date})"
    return None


def validate_env() -> bool:
    """Check that the required settings are present.

    Returns:
        ``True`` when every required setting is filled, otherwise ``False``
        after logging the missing keys.
    """
    missing = []
    if not get_username() or not get_password():
        missing.append("SIAPKERJA_USERNAME/SIAPKERJA_PASSWORD")
    if not settings.activity_log:
        missing.append("ACTIVITY_LOG")
    if not settings.lesson_learned:
        missing.append("LESSON_LEARNED")
    if not settings.obstacles:
        missing.append("OBSTACLES")
    if missing:
        log(f"[FAIL] Variabel berikut wajib diisi di .env: {', '.join(missing)}")
        return False
    return True


def _texts() -> dict[str, str]:
    """Return the daily log text from settings.

    Returns:
        The activity, lesson, and obstacle text keyed by field name.
    """
    return {
        "activity_log": settings.activity_log,
        "lesson_learned": settings.lesson_learned,
        "obstacles": settings.obstacles,
    }


def _print_json(payload) -> None:
    """Print a payload as indented JSON."""
    log(json.dumps(payload, ensure_ascii=False, indent=2, default=str))


def _profile_line(label: str, value: str, width: int = 12) -> str:
    """Format one aligned label and value line.

    Args:
        label: Field label shown on the left.
        value: Field value shown after the padding.
        width: Column width the label is padded to.

    Returns:
        The label padded to the column followed by the value.
    """
    return f"{label + ':':<{width}}{value}"


def manual_texts_missing(texts: dict[str, str]) -> list[str]:
    """Return the daily log fields a manual submission still needs.

    The portal marks activity and lesson as required while obstacles stays
    optional, so only those two block the submission.

    Args:
        texts: Daily log text keyed by field name.

    Returns:
        The missing field names, empty when the submission can proceed.
    """
    required = {"activity_log": "Uraian aktivitas", "lesson_learned": "Pembelajaran"}
    return [label for key, label in required.items() if not texts.get(key, "").strip()]


@network_guard
def cmd_absen(svc: AttendanceService, texts: dict[str, str] | None = None) -> int:
    """Send attendance for today.

    When ``texts`` is provided the app is submitting text the participant
    typed in the manual form, so the saved settings are not consulted. The
    portal stamps the submission with server time, which is why a manual
    submission can only ever record today.

    Args:
        svc: Authenticated attendance service.
        texts: Daily log text overriding the settings, or None to use settings.

    Returns:
        ``0`` on success or a skip, ``1`` on failure.
    """
    if texts is None:
        if not validate_env():
            _mark_attendance("failed")
            notify("[FAIL] Konfigurasi belum lengkap. Lengkapi pengaturan sebelum absen otomatis.")
            return 1
        payload_texts = _texts()
    else:
        missing = manual_texts_missing(texts)
        if missing:
            _mark_attendance("failed")
            log(f"[FAIL] Kolom berikut wajib diisi: {', '.join(missing)}")
            return 1
        payload_texts = {
            "activity_log": texts.get("activity_log", ""),
            "lesson_learned": texts.get("lesson_learned", ""),
            "obstacles": texts.get("obstacles", ""),
        }
    account = svc.me()
    reason = skip_reason(account)
    if reason:
        _mark_attendance("skipped")
        log(f"[SKIP] {reason}. Absen dilewati.")
        return 0
    if svc.get_log(today_str()):
        _mark_attendance("skipped")
        log_notify(ALREADY_ABSEN_MESSAGE)
        return 0
    try:
        with_retry(
            "Absen",
            lambda: svc.clock_in(today_str(), account, payload_texts),
        )
    except Exception as exc:
        if getattr(exc, "status_code", None) == 409:
            _mark_attendance("skipped")
            log_notify(ALREADY_ABSEN_MESSAGE)
            return 0
        _mark_attendance("failed")
        log_notify(f"[FAIL] {user_error_text(exc)}")
        return 1
    _mark_attendance("sent")
    log_notify(f"[OK] Absen {today_str()} berhasil terkirim.")
    return 0


@network_guard
def cmd_remind(svc: AttendanceService) -> int:
    """Send a Telegram reminder when today's attendance is still missing.

    Args:
        svc: Authenticated attendance service.

    Returns:
        ``0`` on success or a skip, ``1`` on failure.
    """
    account = svc.me()
    reason = skip_reason(account)
    if reason:
        _mark_reminder("skipped")
        log(f"[SKIP] {reason}. Pengingat dilewati.")
        return 0
    if svc.get_log(today_str()):
        _mark_reminder("skipped")
        log(f"[OK] Sudah absen pada {today_str()}. Pengingat tidak dikirim.")
        return 0
    _mark_reminder("sent")
    log_notify(
        f"[REMIND] Belum absen MagangHub untuk {today_str()} "
        f"(pukul {now_wib().strftime('%H:%M')} WIB). Segera kirim absen hari ini."
    )
    return 0


def cmd_dry_run() -> int:
    """Show the payload that ``absen`` would send, without submitting it.

    Returns:
        ``0`` on success, ``1`` when configuration is incomplete or login fails.
    """
    if not validate_env():
        return 1
    try:
        account = AttendanceService().me()
    except Exception as exc:
        log(f"[FAIL] Login gagal. {user_error_text(exc)}")
        return 1
    _print_json(AttendanceService.attendance_payload(today_str(), account, _texts()))
    return 0


@network_guard
def cmd_status(svc: AttendanceService, days: int = 1) -> int:
    """Show attendance status.

    Args:
        svc: Authenticated attendance service.
        days: How many days back to show. One means the detailed today view.

    Returns:
        ``0`` on success, ``1`` on failure.
    """
    account = svc.me()
    if days == 1:
        entry = svc.get_log(today_str())
        if not entry:
            reason = skip_reason(account)
            if reason:
                log(reason)
                return 0
            log(f"Belum ada absen pada {today_str()}")
            return 0
        log(f"Status absen {entry.date}")
        log(_profile_line("  Aktivitas", entry.activity_log or "tidak tercatat", width=14))
        log(_profile_line("  Pelajaran", entry.lesson_learned or "tidak tercatat", width=14))
        log(_profile_line("  Kendala", entry.obstacles or "tidak tercatat", width=14))
        log(_profile_line("  Status", _label(entry.state or ""), width=14))
        return 0

    start = date_str(days - 1)
    end = today_str()
    logs = {entry.date: entry for entry in svc.list_logs(start, end)}
    attendances = {record.date: record for record in svc.list_attendances(start, end)}
    holidays = holiday_service()

    for ago in range(days):
        day = date_str(ago)
        if day in logs:
            state = _label(logs[day].state or "")
            log(f"[OK] {day}  Hadir ({state})")
        elif day in attendances and attendances[day].is_leave:
            log(f"[OK] {day}  Izin")
        else:
            holiday = find_holiday(holidays, day, account.province_code)
            if holiday:
                log(f"[OK] {day}  Libur: {holiday.name}")
            else:
                log(f"[OK] {day}  Tidak Hadir")
    return 0


def _joined_rows(svc: AttendanceService, account: Account, start: str, end: str) -> list[dict]:
    """Join daily logs and attendance records into one row per day.

    A day is reported as leave when the attendance record says so, so an
    approved leave never shows up as a missed day. The attendance record's
    ``created_at`` is the only timestamp the portal keeps for a submission;
    ``DailyLog.clock_in`` is null on every real day.

    Args:
        svc: Authenticated attendance service.
        account: Profile carrying the workweek and province code.
        start: First date in ``YYYY-MM-DD`` format, inclusive.
        end: Last date in ``YYYY-MM-DD`` format, inclusive.

    Returns:
        One entry per day from ``end`` back to ``start``, newest first.
    """
    logs = {entry.date: entry for entry in svc.list_logs(start, end)}
    attendances = {record.date: record for record in svc.list_attendances(start, end)}

    holidays: dict[str, Holiday] = {}
    try:
        for holiday in holiday_service().list_holidays():
            if start <= holiday.date <= end and holiday.applies_to(account.province_code):
                holidays[holiday.date] = holiday
    except Exception as exc:
        log(f"[WARN] Daftar libur tidak terbaca: {user_error_text(exc)}")

    rows = []
    today = today_str()
    current = Date.fromisoformat(end)
    first = Date.fromisoformat(start)
    while current >= first:
        day = current.isoformat()
        record = attendances.get(day)
        entry = logs.get(day)
        holiday = holidays.get(day)
        if entry:
            state = "present"
        elif record and record.is_leave:
            state = "leave"
        elif holiday:
            state = "holiday"
        elif _is_off_day_name(day, account):
            state = "off_day"
        elif day > today:
            state = "future"
        elif day == today:
            state = "not_yet"
        else:
            state = "absent"
        rows.append(
            {
                "date": day,
                "state": state,
                "approval": record.approval_status if record else "",
                "clock_in": entry.clock_in if entry else None,
                "created_at": record.created_at if record else None,
                "leave_reason": record.leave_reason if record else None,
                "holiday": holiday.name if holiday else None,
                "holiday_scope": (holiday.scope.upper() or "NATIONAL") if holiday else None,
                "activity_log": entry.activity_log if entry else None,
                "lesson_learned": entry.lesson_learned if entry else None,
                "obstacles": entry.obstacles if entry else None,
            }
        )
        current -= timedelta(days=1)
    return rows


@network_guard
def cmd_history(svc: AttendanceService, days: int = 30, as_json: bool = False) -> int:
    """Show a day-by-day attendance history.

    Attendance records and daily logs are joined so an approved leave day is
    reported as leave rather than as a missed day.

    Args:
        svc: Authenticated attendance service.
        days: How many days back to include.
        as_json: Emit JSON instead of plain lines.

    Returns:
        ``0`` on success, ``1`` on failure.
    """
    account = svc.me()
    rows = _joined_rows(svc, account, date_str(days - 1), today_str())

    if as_json:
        _print_json(rows)
        return 0

    for row in rows:
        if row["state"] == "holiday":
            note = f"Libur: {row['holiday']}"
        else:
            note = HISTORY_NOTE[row["state"]]
        log(f"[OK] {row['date']}  {note}")
    return 0


def _dashboard_summary(rows: list[dict], period: dict) -> dict:
    """Count attendance states over one internship period.

    Args:
        rows: Joined day rows covering at least the period.
        period: Period with ``start_date``, ``end_date``, and ``month_number``.

    Returns:
        Totals for the period, excluding off days and holidays from the
        working-day denominator.
    """
    inside = [row for row in rows if period["start_date"] <= row["date"] <= period["end_date"]]
    present = sum(1 for row in inside if row["state"] == "present")
    leave = sum(1 for row in inside if row["state"] == "leave")
    absent = sum(1 for row in inside if row["state"] == "absent")
    return {
        "month_number": period["month_number"],
        "start_date": period["start_date"],
        "end_date": period["end_date"],
        "present_days": present,
        "leave_days": leave,
        "absent_days": absent,
        "total_days": present + leave + absent,
        "off_days": sum(1 for row in inside if row["state"] == "off_day"),
        "holiday_days": sum(1 for row in inside if row["state"] == "holiday"),
    }


def readiness_issues() -> list[dict]:
    """Return the setup problems that would block an automatic run.

    Only checks the engine can answer are included. The scheduler state belongs
    to the app, which reads it from the operating system directly.

    Returns:
        Issues with ``key`` and ``message``, empty when setup is complete.
    """
    issues: list[dict] = []
    if not get_username() or not get_password():
        issues.append(
            {
                "key": "credentials",
                "message": "Kredensial Siapkerja belum diisi",
            }
        )
    if not (settings.activity_log and settings.lesson_learned and settings.obstacles):
        issues.append(
            {
                "key": "daily_log",
                "message": "Teks absen harian belum diisi",
            }
        )
    bad_times = invalid_reminder_times()
    if bad_times:
        issues.append(
            {
                "key": "reminder_times",
                "message": f"Jam pengingat tidak valid: {', '.join(bad_times)}",
            }
        )
    if not (settings.telegram_bot_token and settings.telegram_chat_id):
        issues.append(
            {
                "key": "telegram",
                "message": "Notifikasi Telegram belum diatur",
            }
        )
    return issues


def cmd_dashboard(svc: AttendanceService, as_json: bool = False) -> int:
    """Show everything the Ringkasan screen needs in one payload.

    Args:
        svc: Authenticated attendance service.
        as_json: Emit JSON instead of plain lines.

    Returns:
        ``0`` on success, ``1`` on failure.
    """
    account = svc.me()
    period = current_period(account)
    if period is None:
        log(NO_PERIOD_MESSAGE)
        return 1

    rows = _joined_rows(svc, account, period["start_date"], today_str())
    summary = _dashboard_summary(rows, period)

    today_row = next((row for row in rows if row["date"] == today_str()), None)
    skip = skip_reason(account)
    submitted = bool(today_row and today_row["state"] == "present")
    issues = readiness_issues()
    payload = {
        "today": {
            "date": today_str(),
            "state": today_row["state"] if today_row else ("not_yet" if not skip else "off_day"),
            "created_at": today_row["created_at"] if today_row else None,
            "skip_reason": skip,
            "can_absen": skip is None and not submitted,
        },
        "summary": summary,
        "recent": rows[:5],
        "pending": {
            "count": sum(1 for row in rows if row["approval"] == "SUBMITTED"),
            "earliest_date": next(
                (row["date"] for row in reversed(rows) if row["approval"] == "SUBMITTED"),
                None,
            ),
        },
        "readiness": {
            "ready": not issues,
            "issues": issues,
        },
        "clock_in_time": settings.clock_in_time,
        "scheduler_state": scheduler.scheduler_state(),
    }

    if as_json:
        _print_json(payload)
        return 0

    log(f"Ringkasan {period['start_date']} s/d {period['end_date']}")
    log(
        f"  Hadir {summary['present_days']} · Izin {summary['leave_days']} · "
        f"Tidak Hadir {summary['absent_days']} dari {summary['total_days']} hari kerja"
    )
    log(f"  Menunggu persetujuan: {payload['pending']['count']} hari")
    return 0


def _calendar_payload(rows: list[dict], periods: list[dict], active: dict) -> dict:
    """Shape the Riwayat calendar payload.

    Every period's day rows are returned so switching between period tabs
    shows that month's days instead of an empty grid; the active period only
    decides which tab opens first.

    Args:
        rows: Joined day rows covering the whole internship.
        periods: Every internship period in chronological order.
        active: The period the calendar opens on.

    Returns:
        The active period, every period label, and the day rows of every
        period in chronological order.
    """
    first = periods[0]["start_date"] if periods else active["start_date"]
    last = periods[-1]["end_date"] if periods else active["end_date"]
    inside = [row for row in rows if first <= row["date"] <= last]
    return {
        "active_period": active["start_date"],
        "periods": [
            {
                "start_date": period["start_date"],
                "end_date": period["end_date"],
                "month_number": period["month_number"],
            }
            for period in periods
        ],
        "rows": list(reversed(inside)),
    }


@network_guard
def cmd_calendar(svc: AttendanceService, period: str = "", as_json: bool = False) -> int:
    """Show the attendance calendar for one internship period.

    Args:
        svc: Authenticated attendance service.
        period: Period start date in ``YYYY-MM-DD`` format. Empty means the
            period containing today.
        as_json: Emit JSON instead of plain lines.

    Returns:
        ``0`` on success, ``1`` when the profile has no internship period.
    """
    account = svc.me()
    periods = internship_periods(account)
    if not periods:
        log(NO_PERIOD_MESSAGE)
        return 1

    active = next(
        (item for item in periods if item["start_date"] == period),
        None,
    )
    if active is None:
        active = current_period(account) or periods[-1]

    rows = _joined_rows(svc, account, periods[0]["start_date"], periods[-1]["end_date"])
    payload = _calendar_payload(rows, periods, active)

    if as_json:
        _print_json(payload)
        return 0

    log(f"Kalender {active['start_date']} s/d {active['end_date']}")
    for row in payload["rows"]:
        log(f"  {row['date']}  {row['state']}")
    return 0


def _is_off_day_name(day: str, account: Account) -> bool:
    """Report whether a date falls on one of the account's off days.

    Args:
        day: Date in ``YYYY-MM-DD`` format.
        account: Profile carrying the server-defined workweek.

    Returns:
        ``True`` when the date's weekday appears in the account off days.
    """
    index = Date.fromisoformat(day).weekday()
    return _matches_off_day(index, account)


@network_guard
def cmd_me(svc: AttendanceService, as_json: bool = False) -> int:
    """Show the authenticated participant's profile.

    Args:
        svc: Authenticated attendance service.
        as_json: Emit JSON instead of plain lines.

    Returns:
        ``0`` on success, ``1`` on failure.
    """
    account = svc.me()
    if as_json:
        _print_json(
            {
                "id": account.id,
                "name": account.name,
                "email": account.email,
                "job_role": account.job_role,
                "company": account.company,
                "company_address": account.company_address,
                "mentor_name": account.mentor_name,
                "mentor_email": account.mentor_email,
                "photo_url": account.photo_url,
                "batch_name": account.batch_name,
                "off_days": account.off_days,
                "start_date": account.start_date,
                "end_date": account.end_date,
                "location": account.location_label,
                "latitude": account.latitude,
                "longitude": account.longitude,
                "province_code": account.province_code,
                "province_name": account.province_name,
                "active": account.active,
            }
        )
        return 0
    log(_profile_line("Nama", account.name))
    log(_profile_line("Email", account.email))
    log(_profile_line("Peran", account.job_role))
    log(_profile_line("Perusahaan", account.company or "-"))
    log(_profile_line("Alamat", account.company_address or "-"))
    log(_profile_line("Mentor", f"{account.mentor_name} <{account.mentor_email}>"))
    log(_profile_line("Batch", account.batch_name))
    log(_profile_line("Periode", f"{account.start_date} s/d {account.end_date}"))
    log(
        _profile_line(
            "Lokasi",
            f"{account.location_label} ({account.latitude}, {account.longitude})",
        )
    )
    log(_profile_line("Hari libur", ", ".join(account.off_days) or "-"))
    log(_profile_line("Aktif", "Ya" if account.active else "Tidak"))
    return 0


@network_guard
def cmd_curriculum(svc: AttendanceService, as_json: bool = False) -> int:
    """Show the internship curriculum across every period.

    Args:
        svc: Authenticated attendance service.
        as_json: Emit JSON instead of plain lines.

    Returns:
        ``0`` on success, ``1`` on failure.
    """
    account = svc.me()
    periods = DevelopmentService().all_curriculums(account)
    if as_json:
        _print_json(
            {
                "account": account.id,
                "periods": [
                    {
                        "start_date": period.start_date,
                        "end_date": period.end_date,
                        "month_number": period.month_number,
                        "report_state": period.report_state,
                        "learning_focus": period.learning_focus,
                        "source": period.source,
                        "materials": [
                            {
                                "id": material.id,
                                "subject": material.subject,
                                "description": material.description,
                                "type": material.type,
                                "sequence": material.sequence,
                                "month": material.month,
                                "duration_days_min": material.duration_days_min,
                                "duration_days_max": material.duration_days_max,
                            }
                            for material in period.materials
                        ],
                    }
                    for period in periods
                ],
            }
        )
        return 0
    for period in periods:
        log(
            f"Periode {period.month_number}: {period.start_date} s/d {period.end_date}"
            f"  (laporan: {period.report_state or 'belum'})"
        )
        for material in period.materials:
            log(f"  - {material.subject} [{material.type}]")
    return 0


@network_guard
def cmd_reports(svc: AttendanceService, as_json: bool = False) -> int:
    """Show monthly mentor evaluations.

    Args:
        svc: Authenticated attendance service.
        as_json: Emit JSON instead of plain lines.

    Returns:
        ``0`` on success, ``1`` on failure.
    """
    account = svc.me()
    reports = DevelopmentService().monthly_reports(account)
    if as_json:
        _print_json(
            [
                {
                    "start_date": report.start_date,
                    "end_date": report.end_date,
                    "state": report.state,
                    "mentor_feedback": report.mentor_feedback,
                    "grades": report.grades,
                    "curriculum_grades": [
                        {"subject": grade.subject, "grade": grade.grade}
                        for grade in report.curriculum_grades
                    ],
                }
                for report in reports
            ]
        )
        return 0
    for report in reports:
        log(f"Periode {report.start_date} s/d {report.end_date}  ({report.state})")
        log(f"  Mentor: {report.mentor_feedback or 'tidak ada catatan'}")
        for aspect, grade in report.grades.items():
            if grade:
                log(f"  {aspect.replace('_', ' ').title()}: {grade}")
        for grade in report.curriculum_grades:
            log(f"  Kurikulum - {grade.subject}: {grade.grade}")
    return 0


@network_guard
def cmd_stipend(svc: AttendanceService, period: str = "", as_json: bool = False) -> int:
    """Show allowance claims and the readiness of the next claim.

    The portal calls this uang saku; the app calls it stipend.

    Args:
        svc: Authenticated attendance service.
        period: Period start date in ``YYYY-MM-DD`` format. Empty means every
            claim plus the readiness of the current period.
        as_json: Emit JSON instead of plain lines.

    Returns:
        ``0`` on success, ``1`` on failure.
    """
    account = svc.me()
    service = DevelopmentService()
    claims = service.claims(period)

    readiness = None
    if not period:
        active = current_period(account)
        if active:
            readiness = service.readiness(account, active["start_date"])

    if as_json:
        payload = {
            "claims": [
                {
                    "period_start": claim.period_start,
                    "period_end": claim.period_end,
                    "result": claim.result,
                    "submitted_at": claim.submitted_at,
                    "total_working_days": claim.total_working_days,
                    "payable_days": claim.payable_days,
                    "present_days": claim.present_days,
                    "paid_leave_days": claim.paid_leave_days,
                    "unpaid_leave_days": claim.unpaid_leave_days,
                    "missing_days": claim.missing_days,
                    "absent_days": claim.absent_days,
                    "rejected_days": claim.rejected_days,
                    "ineligible_days": claim.ineligible_days,
                    "bank_account": {
                        "account_holder_name": claim.bank_account.holder_name,
                        "account_number": claim.bank_account.account_number,
                        "bank_code": claim.bank_account.bank_code,
                        "bank_name": claim.bank_account.bank_name,
                    },
                }
                for claim in claims
            ],
            "readiness": None,
        }
        if readiness is not None:
            payload["readiness"] = {
                "period_start": readiness.period_start,
                "period_end": readiness.period_end,
                "ready": readiness.ready,
                "window": {
                    "opens_at": readiness.window.opens_at,
                    "closes_at": readiness.window.closes_at,
                    "is_open": readiness.window.is_open,
                },
                "blockers": [
                    {"code": blocker.code, "message": blocker.message, "dates": blocker.dates}
                    for blocker in readiness.blockers
                ],
            }
        _print_json(payload)
        return 0

    for claim in claims:
        log(
            f"{claim.period_start} s/d {claim.period_end}  {_label(claim.result)}  "
            f"hadir {claim.present_days}/{claim.total_working_days}"
        )
    if readiness is not None:
        log(
            f"Siap diajukan: {'Ya' if readiness.ready else 'Belum'} "
            f"({readiness.period_start} s/d {readiness.period_end})"
        )
        log(f"  Jendela: {readiness.window.opens_at} s/d {readiness.window.closes_at}")
        for blocker in readiness.blockers:
            log(f"  - {blocker.message}")
    return 0


def cmd_doctor() -> int:
    """Run setup self-checks.

    Returns:
        ``0`` when every check passes, ``1`` otherwise.
    """
    failed = 0

    if validate_env():
        log("[OK] Variabel wajib lengkap.")
    else:
        failed += 1

    bad_times = invalid_reminder_times()
    if not bad_times:
        log("[OK] Jam pengingat di REMINDER_TIMES valid.")
    else:
        log(f"[FAIL] Jam pengingat tidak valid: {', '.join(bad_times)}")
        failed += 1

    account = None
    try:
        svc = AttendanceService()
        svc.login()
        account = svc.me()
        log(f"[OK] Login berhasil sebagai {account.name}.")
    except Exception as exc:
        log(f"[FAIL] Login gagal. {user_error_text(exc)}")
        failed += 1

    if account is not None:
        try:
            total = len(holiday_service().list_holidays())
            log(f"[OK] Daftar libur terbaca: {total} entri.")
        except Exception as exc:
            log(f"[WARN] Daftar libur tidak terbaca, absen tetap berjalan: {user_error_text(exc)}")
        try:
            periods = DevelopmentService().all_curriculums(account)
            log(f"[OK] Kurikulum terbaca: {len(periods)} periode.")
        except Exception as exc:
            log(f"[WARN] Kurikulum tidak terbaca: {user_error_text(exc)}")

    if settings.telegram_bot_token and settings.telegram_chat_id:
        notify("Notifikasi Telegram aktif. (Pesan tes dari doctor.)")
        log("[OK] Pesan tes terkirim, cek HP Anda.")
    else:
        log("[SKIP] Notifikasi Telegram belum dikonfigurasi.")

    log("[SKIP] Pemeriksaan scheduler dilakukan oleh app.")

    if failed:
        log(f"[FAIL] Doctor: {failed} pemeriksaan gagal.")
        return 1
    log("[OK] Doctor: semua pemeriksaan lolos.")
    return 0
