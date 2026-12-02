"""Build the engine sidecar with PyInstaller.

The build produces ``backend/dist/auto-absen-engine/``. The desktop shell bundles
that directory as an external binary, so this script is the single entry point
that keeps the frontend and the Python sidecar in sync.
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_DIR = BACKEND_DIR.parent
FRONTEND_DIR = REPO_DIR / "frontend"
SPEC_FILE = BACKEND_DIR / "pyinstaller.spec"
DIST_DIR = BACKEND_DIR / "dist"
WORK_DIR = BACKEND_DIR / "build"


def build_frontend() -> int:
    """Build the React frontend into ``frontend/dist``.

    Returns:
        The child process exit code.

    Raises:
        FileNotFoundError: When ``bun`` is not installed or not on ``PATH``.
    """
    bun = shutil.which("bun")
    if bun is None:
        raise FileNotFoundError("bun is not installed; see https://bun.sh")
    completed = subprocess.run([bun, "run", f"--cwd={FRONTEND_DIR}", "build"], check=False)
    return completed.returncode


def build_sidecar() -> int:
    """Run PyInstaller against the checked-in spec.

    Returns:
        The child process exit code.
    """
    completed = subprocess.run(
        [
            sys.executable,
            "-m",
            "PyInstaller",
            "--noconfirm",
            "--clean",
            "--distpath",
            str(DIST_DIR),
            "--workpath",
            str(WORK_DIR),
            str(SPEC_FILE),
        ],
        check=False,
    )
    return completed.returncode


def main() -> int:
    """Build the frontend and the sidecar, then report success.

    Returns:
        ``0`` when both builds pass, the first failing exit code otherwise.
    """
    parser = argparse.ArgumentParser(description="Build the Auto Absen engine sidecar")
    parser.add_argument(
        "--skip-frontend",
        action="store_true",
        help="Reuse the existing frontend/dist instead of rebuilding it",
    )
    args = parser.parse_args()

    if not args.skip_frontend:
        exit_code = build_frontend()
        if exit_code != 0:
            return exit_code

    exit_code = build_sidecar()
    if exit_code == 0:
        print(f"[OK] Sidecar built at {DIST_DIR / 'auto-absen-engine'}")
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
