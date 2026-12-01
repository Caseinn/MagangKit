"""WIB (UTC+7) time utilities."""

from datetime import datetime, timedelta, timezone

WIB = timezone(timedelta(hours=7))


def now_wib() -> datetime:
    """Return the current datetime in WIB.

    Returns:
        Datetime with the WIB timezone.
    """
    return datetime.now(WIB)


def today_str() -> str:
    """Return today's date as ``YYYY-MM-DD``.

    Returns:
        Date string.
    """
    return date_str()


def date_str(days_ago: int = 0) -> str:
    """Return the date N days ago as ``YYYY-MM-DD``.

    Args:
        days_ago: How many days back. Zero means today.

    Returns:
        Date string.
    """
    return (now_wib() - timedelta(days=days_ago)).strftime("%Y-%m-%d")


def parse_time(value: str) -> tuple[int, int] | None:
    """Parse an ``HH:MM`` clock time.

    Args:
        value: Candidate clock time.

    Returns:
        ``(hour, minute)`` when valid, otherwise None.
    """
    parts = value.strip().split(":")
    if len(parts) != 2 or not all(part.isdigit() for part in parts):
        return None
    hour, minute = int(parts[0]), int(parts[1])
    if 0 <= hour <= 23 and 0 <= minute <= 59:
        return hour, minute
    return None


def minutes_until(moment: str) -> int:
    """Return how many minutes remain until an ``HH:MM`` time today.

    Args:
        moment: Clock time in ``HH:MM`` format.

    Returns:
        Minutes remaining, or a negative number when the time has passed.
    """
    parsed = parse_time(moment)
    if parsed is None:
        return 0
    now = now_wib()
    target = now.replace(hour=parsed[0], minute=parsed[1], second=0, microsecond=0)
    return int((target - now).total_seconds() // 60)
