"""Console and file logging."""

import sys

from app.paths import data_dir
from app.utils.permissions import restrict_to_current_user
from app.utils.time import now_wib

LOG_FILE = data_dir() / "absen.log"


def log(msg: str) -> None:
    """Print a message and append it to the log file with a timestamp.

    Never raises, so logging cannot break the attendance flow. The first
    successful write also narrows the log file's permissions to the current
    user.

    Args:
        msg: Message text.
    """
    if sys.stdout is not None:
        print(msg)
        sys.stdout.flush()
    try:
        with open(LOG_FILE, "a", encoding="utf-8") as handle:
            handle.write(f"{now_wib().strftime('%Y-%m-%d %H:%M:%S')} {msg}\n")
        restrict_to_current_user(LOG_FILE)
    except OSError:
        pass
