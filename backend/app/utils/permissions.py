"""Best-effort file permission tightening for local app data.

The app keeps runtime files next to the project: ``app-state.json`` and
``absen.log``. On a shared machine another local account could otherwise read
them. This module narrows access to the current user where the platform allows
it, and never raises: a failure to tighten permissions must not break a write.
"""

import os
import subprocess
import sys
from pathlib import Path

_restricted: set[str] = set()


def restrict_to_current_user(path: Path) -> bool:
    """Limit a file's access to the current user, once per resolved path.

    Args:
        path: File to tighten. A missing file is skipped.

    Returns:
        ``True`` when the permission was applied or already applied in this
        process, ``False`` when the platform call could not be made.
    """
    try:
        resolved = str(path.resolve())
    except OSError:
        return False
    if resolved in _restricted:
        return True
    if not path.exists():
        return False
    applied = _apply(path)
    if applied:
        _restricted.add(resolved)
    return applied


def _apply(path: Path) -> bool:
    """Apply the platform-specific permission change.

    Args:
        path: Existing file to tighten.

    Returns:
        ``True`` when the change was applied, ``False`` otherwise.
    """
    try:
        if sys.platform == "win32":
            user = os.environ.get("USERNAME")
            if not user:
                return False
            result = subprocess.run(
                [
                    "icacls",
                    str(path),
                    "/inheritance:r",
                    "/grant:r",
                    f"{user}:F",
                ],
                capture_output=True,
                text=True,
                check=False,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
            return result.returncode == 0
        os.chmod(path, 0o600)
        return True
    except OSError:
        return False
