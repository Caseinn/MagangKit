"""Run the frontend formatter and linter from the repository root.

Prettier and ESLint resolve plugins relative to their configuration, so they
must execute with ``frontend/`` as the working directory, while ``pre-commit``
invokes hooks from the repository root. This wrapper delegates to the
``package.json`` scripts through ``bun run --cwd``.
"""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

FRONTEND_ROOT = Path(__file__).resolve().parents[2] / "frontend"
SCRIPTS = ("format", "lint")


def run_script(name: str) -> int:
    """Run one frontend package script.

    Args:
        name: The ``package.json`` script name, such as ``format`` or ``lint``.

    Returns:
        The child process exit code.

    Raises:
        FileNotFoundError: When ``bun`` is not installed or not on ``PATH``.
    """
    bun = shutil.which("bun")
    if bun is None:
        raise FileNotFoundError("bun is not installed; see https://bun.sh")

    completed = subprocess.run(
        [bun, "run", f"--cwd={FRONTEND_ROOT}", name],
        check=False,
    )
    return completed.returncode


def main() -> int:
    """Run every frontend script and report the first failure.

    Returns:
        ``0`` when all scripts pass, the first failing exit code otherwise.
    """
    for name in SCRIPTS:
        exit_code = run_script(name)
        if exit_code != 0:
            return exit_code
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
