"""Bridge from the App API to the engine CLI.

The server never imports ``app``; every engine read or write runs in a
persistent ``main.py worker`` subprocess. Keeping the worker alive means the
interpreter startup, imports, and SSO login are paid once per app session
instead of once per request. A small worker pool keeps concurrent requests from
queueing behind each other.

Each request is sent as one JSON line on the worker's stdin and the worker
replies with one JSON line on its stdout.
"""

import atexit
import json
import os
import queue
import subprocess
import sys
import threading
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
MAIN_SCRIPT = BACKEND_DIR / "main.py"
ENGINE_TIMEOUT = 90
WORKER_POOL_SIZE = max(2, min(4, os.cpu_count() or 2))


def _is_frozen() -> bool:
    """Report whether the server runs inside a frozen executable bundle.

    The server must not import the engine package, so frozen detection is done
    from ``sys`` directly instead of through ``app.paths``.

    Returns:
        ``True`` when a bundler such as PyInstaller marked the process frozen.
    """
    return bool(getattr(sys, "frozen", False))


def _worker_command() -> list[str]:
    """Return the command line that starts one engine worker.

    A frozen build re-enters the installed executable with the ``worker``
    action, while development runs the interpreter against ``main.py``.

    Returns:
        The worker command and its arguments.
    """
    if _is_frozen():
        return [sys.executable, "worker"]
    return [sys.executable, "-X", "utf8", str(MAIN_SCRIPT), "worker"]


class EngineError(RuntimeError):
    """Raised when the engine exits unexpectedly or rejects a request."""


class _Worker:
    """One persistent ``main.py worker`` process with a request lock."""

    def __init__(self) -> None:
        """Initialize a worker that starts its process on first use."""
        self._process: subprocess.Popen | None = None
        self._replies: queue.Queue = queue.Queue()
        self._lock = threading.Lock()

    def _start(self) -> None:
        """Start the process and the thread that reads its replies."""
        flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
        env = {**os.environ, "PYTHONIOENCODING": "utf-8"}
        self._process = subprocess.Popen(
            _worker_command(),
            cwd=str(BACKEND_DIR),
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            text=True,
            encoding="utf-8",
            bufsize=1,
            creationflags=flags,
            env=env,
        )
        self._replies = queue.Queue()
        threading.Thread(
            target=self._read_replies,
            args=(self._process, self._replies),
            daemon=True,
        ).start()

    @staticmethod
    def _read_replies(process: subprocess.Popen, replies: queue.Queue) -> None:
        """Forward the worker's stdout lines into its reply queue.

        Args:
            process: The process whose stdout is read.
            replies: Queue that receives every stdout line, then ``None``.
        """
        if process.stdout is None:
            replies.put(None)
            return
        for line in process.stdout:
            replies.put(line)
        replies.put(None)

    def stop(self) -> None:
        """Terminate the worker process, ignoring an already-dead process."""
        process = self._process
        self._process = None
        if process is None:
            return
        try:
            process.terminate()
            process.wait(timeout=5)
        except (OSError, subprocess.TimeoutExpired):
            try:
                process.kill()
            except OSError:
                pass

    def _response(self, request: dict) -> dict:
        """Exchange one request and reply with a freshly started process.

        Args:
            request: Request object to serialize onto the worker's stdin.

        Returns:
            The parsed reply object from the worker.

        Raises:
            EngineError: When the worker dies or does not reply in time.
        """
        if self._process is None or self._process.poll() is not None:
            self._start()
        process = self._process
        if process is None or process.stdin is None:
            raise EngineError("Engine tidak dapat dijalankan")
        try:
            process.stdin.write(json.dumps(request, ensure_ascii=False) + "\n")
            process.stdin.flush()
        except (BrokenPipeError, OSError) as exc:
            raise EngineError("Engine berhenti saat menerima permintaan") from exc
        try:
            line = self._replies.get(timeout=ENGINE_TIMEOUT)
        except queue.Empty as exc:
            raise EngineError("Engine tidak merespons tepat waktu") from exc
        if line is None:
            raise EngineError("Engine berhenti tanpa balasan")
        return json.loads(line)

    def call(self, request: dict) -> dict:
        """Run one request, restarting the worker once if it had died.

        Args:
            request: Request object for the worker.

        Returns:
            The worker's value payload.

        Raises:
            EngineError: When the request fails or keeps failing.
        """
        with self._lock:
            if self._process is not None and self._process.poll() is not None:
                self.stop()
            try:
                response = self._response(request)
            except (EngineError, json.JSONDecodeError):
                self.stop()
                response = self._response(request)
            if not response.get("ok"):
                raise EngineError(str(response.get("error") or "Engine gagal"))
            return response.get("value")


_pool: queue.Queue | None = None
_workers: list[_Worker] = []
_pool_lock = threading.Lock()


def _ensure_pool() -> queue.Queue:
    """Create the worker pool once and return the queue of idle workers.

    Returns:
        A queue holding every worker in the pool.
    """
    global _pool
    with _pool_lock:
        if _pool is None:
            _workers.extend(_Worker() for _ in range(WORKER_POOL_SIZE))
            _pool = queue.Queue()
            for worker in _workers:
                _pool.put(worker)
            atexit.register(_stop_pool)
        return _pool


def _stop_pool() -> None:
    """Terminate every worker in the pool."""
    for worker in _workers:
        worker.stop()


def _run_request(request: dict):
    """Send one request through an idle worker and return its value.

    Args:
        request: Request object for the worker.

    Returns:
        The worker's value payload.

    Raises:
        EngineError: When the worker fails the request.
    """
    pool = _ensure_pool()
    worker = pool.get()
    try:
        return worker.call(request)
    finally:
        pool.put(worker)


def api_action(action: str, payload: dict | None = None):
    """Run an app action through the engine.

    Args:
        action: App action name.
        payload: Request body as a dict, or None for an empty body.

    Returns:
        The action's JSON payload.

    Raises:
        EngineError: When the engine fails or rejects the request.
    """
    return _run_request({"kind": "api", "action": action, "payload": payload or {}})


def read_action(action: str, extra: list[str] | None = None):
    """Run a reading action that returns JSON.

    Args:
        action: Engine action such as ``dashboard`` or ``reports``.
        extra: Additional arguments such as ``--period``.

    Returns:
        The action's JSON payload.

    Raises:
        EngineError: When the engine fails or rejects the request.
    """
    return _run_request({"kind": "read", "action": action, "extra": extra or []})
