"""Filesystem locations for bundled resources and writable app data.

A development checkout reads and writes the repository, so existing paths keep
working. A frozen build ships read-only resources beside the executable and
writes mutable state, logs, and locks to the user's local app data, so the
install directory can stay read-only and the operating system can replace it
during an update.
"""

import os
import sys
from pathlib import Path

APP_DIR_NAME = "AutoAbsen"


def is_frozen() -> bool:
    """Report whether the code runs from a frozen executable bundle.

    Returns:
        ``True`` when a bundler such as PyInstaller marked the process frozen.
    """
    return bool(getattr(sys, "frozen", False))


def resource_dir() -> Path:
    """Return the directory holding bundled read-only resources.

    Returns:
        The bundler extraction directory when frozen, otherwise the ``backend``
        package root that also holds ``main.py``.
    """
    if is_frozen():
        bundled = getattr(sys, "_MEIPASS", "")
        return Path(bundled) if bundled else Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parents[1]


def data_dir() -> Path:
    r"""Return the writable directory for state, logs, and locks.

    Returns:
        The repository root in development, otherwise
        ``%LOCALAPPDATA%\\AutoAbsen``, created on first use.

    Raises:
        OSError: When the frozen data directory cannot be created.
    """
    if not is_frozen():
        return Path(__file__).resolve().parents[2]
    local = os.environ.get("LOCALAPPDATA")
    base = Path(local) if local else Path.home() / "AppData" / "Local"
    target = base / APP_DIR_NAME
    target.mkdir(parents=True, exist_ok=True)
    return target
