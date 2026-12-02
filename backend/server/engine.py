"""Bridge from the App API to the engine CLI.

The server never imports ``app``; every engine read or write is a subprocess of
``main.py``. App actions are called as ``main.py api --api-action ...``
and reading actions as ``main.py <action> --json``. The subprocess prints one
JSON object on stdout, which is returned as a dict.
"""

import json
import subprocess
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
MAIN_SCRIPT = BACKEND_DIR / "main.py"
ENGINE_TIMEOUT = 90


class EngineError(RuntimeError):
    """Raised when the engine exits non-zero or prints something else than JSON."""


def _run(args: list[str]) -> dict | list:
    """Run the engine and return its parsed JSON output.

    Args:
        args: Arguments passed after the ``main.py`` script path.

    Returns:
        The parsed JSON payload, either an object or a list.

    Raises:
        EngineError: When the engine fails or its output is not JSON.
    """
    try:
        completed = subprocess.run(
            [sys.executable, str(MAIN_SCRIPT), *args],
            cwd=str(BACKEND_DIR),
            capture_output=True,
            text=True,
            timeout=ENGINE_TIMEOUT,
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise EngineError("Engine tidak merespons tepat waktu") from exc
    stdout = completed.stdout.strip()
    payload = _last_json(stdout)
    if isinstance(payload, dict) and "error" in payload and completed.returncode != 0:
        raise EngineError(str(payload["error"]))
    if completed.returncode != 0 and payload is None:
        raise EngineError(completed.stderr.strip() or "Engine gagal")
    return payload


def _last_json(text: str) -> dict | list | None:
    """Return the last JSON value printed by the engine.

    Engine actions may log progress lines before the final JSON payload, and the
    payload may span multiple lines. The parser therefore tries each position
    where a JSON value could start, scanning from the end, until one parses.

    Args:
        text: Captured stdout.

    Returns:
        The last JSON value, or None when no trailing block parses.
    """
    starts = [index for index, char in enumerate(text) if char in "{["]
    for index in reversed(starts):
        try:
            return json.loads(text[index:])
        except json.JSONDecodeError:
            continue
    return None


def api_action(action: str, payload: dict | None = None) -> dict:
    """Run an app action through the engine.

    Args:
        action: App action name.
        payload: Request body as a dict, or None for an empty body.

    Returns:
        The action's JSON payload.

    Raises:
        EngineError: When the engine fails or its output is not JSON.
    """
    body = json.dumps(payload or {})
    return _run(["api", "--api-action", action, "--input", body])


def read_action(action: str, extra: list[str] | None = None) -> dict | list:
    """Run a reading action that returns JSON.

    Args:
        action: Engine action such as ``dashboard`` or ``reports``.
        extra: Additional arguments such as ``--period``.

    Returns:
        The action's JSON payload.

    Raises:
        EngineError: When the engine fails or its output is not JSON.
    """
    return _run([action, "--json", *(extra or [])])
