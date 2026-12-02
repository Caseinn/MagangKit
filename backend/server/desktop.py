"""Desktop entry that serves the App API on a loopback port.

The desktop shell starts this module, waits for a ready signal, and then opens a
window on the printed URL. The server binds an ephemeral loopback port so it
never collides with another program, and a small instance file lets a second
launch detect that the app is already running instead of starting a second
server.
"""

import json
import os
import socket
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

import uvicorn

from server.main import app

HOST = "127.0.0.1"
READY_TIMEOUT_SECONDS = 15
SHUTDOWN_TIMEOUT_SECONDS = 5
INSTANCE_FILE = Path(tempfile.gettempdir()) / "auto-absen-desktop.json"


def _ensure_stdio() -> None:
    """Give a windowed frozen build valid stdout and stderr streams.

    A windowed executable has no console, so ``sys.stdout`` and ``sys.stderr``
    are None and uvicorn's logging setup fails. A log in the temporary directory
    keeps the server's diagnostics without touching the user's data.
    """
    if sys.stdout is not None and sys.stderr is not None:
        return
    sink = open(
        Path(tempfile.gettempdir()) / "auto-absen-server.log",
        "a",
        encoding="utf-8",
        buffering=1,
    )
    if sys.stdout is None:
        sys.stdout = sink
    if sys.stderr is None:
        sys.stderr = sink


def free_port(host: str = HOST) -> int:
    """Return an unused TCP port on the host.

    Args:
        host: Address the port must be free on.

    Returns:
        A port number that was free when the socket closed.
    """
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind((host, 0))
        return int(sock.getsockname()[1])


def is_healthy(port: int, host: str = HOST, timeout: float = 0.3) -> bool:
    """Report whether the App API answers its health check.

    Args:
        port: Port the API should listen on.
        host: Address to probe.
        timeout: Per-request timeout in seconds.

    Returns:
        ``True`` when ``/api/health`` answers with a success status.
    """
    url = f"http://{host}:{port}/api/health"
    try:
        with urllib.request.urlopen(url, timeout=timeout) as response:
            return response.status == 200
    except (urllib.error.URLError, OSError):
        return False


def running_port() -> int | None:
    """Return the port of an already-running instance, if any.

    Returns:
        The live instance's port, or None when no instance answers.
    """
    try:
        data = json.loads(INSTANCE_FILE.read_text(encoding="utf-8"))
        port = int(data["port"])
    except (OSError, ValueError, KeyError, TypeError):
        return None
    return port if is_healthy(port) else None


def _write_instance(port: int) -> None:
    """Record this instance's port for a later launch to find.

    Args:
        port: Port this instance listens on.
    """
    payload = json.dumps({"port": port, "pid": os.getpid()})
    temporary = INSTANCE_FILE.with_suffix(".tmp")
    try:
        temporary.write_text(payload, encoding="utf-8")
        os.replace(temporary, INSTANCE_FILE)
    except OSError:
        pass


def _clear_instance() -> None:
    """Remove the instance file, ignoring an absent file."""
    try:
        INSTANCE_FILE.unlink(missing_ok=True)
    except OSError:
        pass


class DesktopServer:
    """A uvicorn server running on a background thread."""

    def __init__(self, host: str = HOST, port: int = 0) -> None:
        """Prepare a server that binds on first start.

        Args:
            host: Address to bind.
            port: Port to bind, or ``0`` to pick a free one on start.
        """
        self.host = host
        self._requested_port = port
        self.port = 0
        self._server: uvicorn.Server | None = None
        self._thread: threading.Thread | None = None

    def start(self) -> int:
        """Start the server and wait until it answers the health check.

        Returns:
            The bound port.

        Raises:
            TimeoutError: When the server does not become ready in time.
        """
        self.port = self._requested_port or free_port(self.host)
        config = uvicorn.Config(
            app,
            host=self.host,
            port=self.port,
            log_level="warning",
            access_log=False,
        )
        self._server = uvicorn.Server(config)
        self._thread = threading.Thread(target=self._server.run, daemon=True)
        self._thread.start()
        deadline = time.monotonic() + READY_TIMEOUT_SECONDS
        while time.monotonic() < deadline:
            if is_healthy(self.port, self.host):
                return self.port
            if self._thread is not None and not self._thread.is_alive():
                break
            time.sleep(0.05)
        self.stop()
        raise TimeoutError("Server aplikasi tidak siap tepat waktu")

    def stop(self) -> None:
        """Ask the server to exit and wait for its thread to finish."""
        if self._server is not None:
            self._server.should_exit = True
        if self._thread is not None:
            self._thread.join(timeout=SHUTDOWN_TIMEOUT_SECONDS)
            self._thread = None
        self._server = None


def run(port: int = 0, port_file: str = "") -> int:
    """Serve the App API until interrupted, announcing the port.

    Args:
        port: Port to bind, or ``0`` to pick a free one.
        port_file: Path that receives ``{"port": N}`` once the server is ready.

    Returns:
        ``0`` on a clean shutdown, ``1`` when an instance is already running.
    """
    _ensure_stdio()
    existing = running_port()
    if existing is not None:
        print(json.dumps({"port": existing, "already_running": True}), flush=True)
        return 1
    server = DesktopServer(port=port)
    try:
        bound = server.start()
    except TimeoutError as exc:
        print(json.dumps({"error": str(exc)}), flush=True)
        return 1
    _write_instance(bound)
    if port_file:
        Path(port_file).write_text(json.dumps({"port": bound}), encoding="utf-8")
    print(json.dumps({"port": bound}), flush=True)
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        pass
    finally:
        server.stop()
        _clear_instance()
    return 0
