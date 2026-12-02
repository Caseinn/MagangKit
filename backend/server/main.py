"""FastAPI App API.

Serves every endpoint the App frontend calls and, in a packaged build, the
built frontend itself. The API never imports the engine: it shells out through
``server.engine`` to ``backend/main.py``.

A login is required on every launch. The authenticated session lives in memory
only, so restarting the app always starts unauthenticated even though the
Siapkerja credential stays in the OS keyring for the engine to use.
"""

import secrets
import sys
from dataclasses import dataclass
from pathlib import Path, PureWindowsPath
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware

from server import contracts
from server.engine import EngineError, api_action, read_action


def _frontend_dist() -> Path:
    """Return the directory that holds the built frontend.

    Returns:
        ``frontend/dist`` beside the repository in development, or inside the
        frozen bundle when packaged.
    """
    if getattr(sys, "frozen", False):
        base = Path(getattr(sys, "_MEIPASS", Path(sys.executable).parent))
    else:
        base = Path(__file__).resolve().parents[2]
    return base / "frontend" / "dist"


FRONTEND_DIST = _frontend_dist()

SESSION_COOKIE = "auto_absen_session"
LOOPBACK_HOSTS = ("127.0.0.1", "localhost", "::1")
ALLOWED_ORIGINS = ("http://localhost:5173", "http://127.0.0.1:5173")
SAFE_METHODS = frozenset({"GET", "HEAD", "OPTIONS"})


@dataclass
class Session:
    """The in-memory login state for the current launch."""

    authenticated: bool = False
    token: str = ""
    username: str = ""


def _call(reader, *args, status_code: int):
    """Call an engine bridge and map its failures to an HTTP error.

    Args:
        reader: Engine bridge, either ``api_action`` or ``read_action``.
        *args: Positional arguments forwarded to ``reader``.
        status_code: HTTP status used when the engine fails.

    Returns:
        The reader's JSON payload.

    Raises:
        HTTPException: With ``status_code`` when the engine fails.
    """
    try:
        return reader(*args)
    except EngineError as exc:
        raise HTTPException(status_code=status_code, detail=str(exc)) from exc


def _engine_call(action: str, payload: dict | None = None, status_code: int = 400) -> dict:
    """Run an app action, mapping engine failures to HTTP errors.

    Args:
        action: App action name.
        payload: Request body, or None.
        status_code: HTTP status used when the engine rejects the request.

    Returns:
        The action's JSON payload.

    Raises:
        HTTPException: With ``status_code`` when the engine rejects the request.
    """
    return _call(api_action, action, payload, status_code=status_code)


def _read_call(action: str, extra: list[str] | None = None):
    """Run a reading action, mapping engine failures to HTTP errors.

    Args:
        action: Engine action name.
        extra: Additional CLI arguments.

    Returns:
        The action's JSON payload.

    Raises:
        HTTPException: With status 502 when the engine fails.
    """
    return _call(read_action, action, extra, status_code=502)


def _origin_allowed(request: Request) -> bool:
    """Report whether a request's origin permits a state-changing call.

    A same-origin browser request sends ``Origin`` matching the host it already
    reached, and ``TrustedHostMiddleware`` has limited that host to loopback, so
    that case is accepted. The Vite development origins are accepted so the
    dev server can call the API. Anything else is a foreign origin.

    Args:
        request: Incoming request.

    Returns:
        ``True`` when the request may proceed, ``False`` for a foreign origin.
    """
    origin = request.headers.get("origin")
    if not origin:
        return request.headers.get("sec-fetch-site", "") in ("", "same-origin", "none")
    if origin in ALLOWED_ORIGINS:
        return True
    return urlparse(origin).hostname == request.url.hostname


def _has_session(session: Session, request: Request) -> bool:
    """Report whether a request carries this launch's valid session cookie.

    Args:
        session: The launch's in-memory session.
        request: Incoming request.

    Returns:
        ``True`` when the session is authenticated and the cookie matches.
    """
    presented = request.cookies.get(SESSION_COOKIE, "")
    return (
        session.authenticated
        and bool(presented)
        and bool(session.token)
        and secrets.compare_digest(presented, session.token)
    )


def _static_candidate(path: str) -> Path | None:
    """Resolve a request path to a file inside the built frontend, if any.

    Args:
        path: Requested asset path from the catch-all route.

    Returns:
        The resolved file under the frontend build, or None when the path is
        absolute, uses a drive or UNC form, escapes the build root, or is not a
        regular file.
    """
    if not path or path.startswith(("/", "\\")) or PureWindowsPath(path).drive:
        return None
    root = FRONTEND_DIST.resolve()
    try:
        candidate = (root / path).resolve()
    except (OSError, RuntimeError):
        return None
    if not candidate.is_relative_to(root) or not candidate.is_file():
        return None
    return candidate


def create_app() -> FastAPI:
    """Build the App application.

    Returns:
        The configured FastAPI app.
    """
    app = FastAPI(
        title="Auto Absen",
        version="1.0.0",
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
    )
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=[*LOOPBACK_HOSTS, "testserver"],
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(ALLOWED_ORIGINS),
        allow_methods=["*"],
        allow_headers=["*"],
    )
    session = Session()

    @app.middleware("http")
    async def reject_cross_site_unsafe(request: Request, call_next):
        """Reject a state-changing request that a foreign origin initiated.

        Args:
            request: Incoming request.
            call_next: Next ASGI handler.

        Returns:
            The downstream response, or a 403 for a cross-site unsafe request.
        """
        if request.method in SAFE_METHODS or _origin_allowed(request):
            return await call_next(request)
        return JSONResponse(
            status_code=403,
            content={"detail": "Permintaan lintas situs ditolak."},
        )

    def require_session(request: Request) -> None:
        """Reject a request unless it carries this launch's session cookie.

        Args:
            request: Incoming request carrying the session cookie.

        Raises:
            HTTPException: With status 401 when the session is missing.
        """
        if not _has_session(session, request):
            raise HTTPException(status_code=401, detail="Belum masuk. Silakan login kembali.")

    @app.get("/api/health")
    def get_health() -> dict:
        """Report that the local API is accepting requests.

        The desktop shell polls this before it opens the window, so it can wait
        for the sidecar to finish starting.

        Returns:
            A constant readiness payload.
        """
        return {"ok": True}

    @app.get("/api/session", response_model=contracts.SessionStatus)
    def get_session(request: Request) -> dict:
        """Return whether the app is authenticated for this launch.

        Args:
            request: Incoming request carrying the session cookie.

        Returns:
            The session status with ``authenticated`` and ``username``.
        """
        authenticated = _has_session(session, request)
        return {
            "authenticated": authenticated,
            "username": session.username if authenticated else "",
        }

    @app.post("/api/login", response_model=contracts.LoginResult)
    def post_login(body: contracts.LoginRequest, response: Response) -> dict:
        """Verify a credential against MagangHub and start a session.

        Args:
            body: The username and password submitted from the login form.
            response: Response that receives the session cookie.

        Returns:
            The authenticated name and username.
        """
        result = _engine_call(
            "login",
            {"username": body.username, "password": body.password},
            status_code=401,
        )
        session.authenticated = True
        session.token = secrets.token_urlsafe(32)
        session.username = result["username"]
        response.set_cookie(
            SESSION_COOKIE,
            session.token,
            httponly=True,
            path="/",
            samesite="strict",
        )
        return {"name": result["name"], "username": result["username"]}

    @app.delete("/api/session", response_model=contracts.SessionStatus)
    def delete_session(response: Response) -> dict:
        """End the current session without removing the stored credential.

        Args:
            response: Response that clears the session cookie.

        Returns:
            The cleared session status.
        """
        session.authenticated = False
        session.token = ""
        session.username = ""
        response.delete_cookie(SESSION_COOKIE, path="/")
        return {"authenticated": False, "username": ""}

    protected = APIRouter(dependencies=[Depends(require_session)])

    @protected.get("/api/credential", response_model=contracts.CredentialStatus)
    def get_credential() -> dict:
        """Return whether a Siapkerja credential is stored.

        Returns:
            The credential status with ``configured`` and ``username``.
        """
        return _engine_call("credential")

    @protected.delete("/api/credential", response_model=contracts.CredentialStatus)
    def delete_credential(response: Response) -> dict:
        """Remove the stored Siapkerja credential and end the session.

        Args:
            response: Response that clears the session cookie.

        Returns:
            The cleared credential status.
        """
        result = _engine_call("clear-credential")
        session.authenticated = False
        session.token = ""
        session.username = ""
        response.delete_cookie(SESSION_COOKIE, path="/")
        return result

    @protected.get("/api/telegram", response_model=contracts.TelegramConfig)
    def get_telegram() -> dict:
        """Return the Telegram bot settings.

        Returns:
            The chat id, whether it is configured, and a token hint.
        """
        return _engine_call("telegram")

    @protected.put("/api/telegram", response_model=contracts.TelegramConfig)
    def put_telegram(body: contracts.TelegramInput) -> dict:
        """Save the Telegram bot settings.

        Args:
            body: The bot token and chat id to save.

        Returns:
            The saved settings, hiding the token.
        """
        return _engine_call("save-telegram", body.model_dump())

    @protected.delete("/api/telegram", response_model=contracts.TelegramConfig)
    def delete_telegram() -> dict:
        """Remove the Telegram bot settings.

        Returns:
            The cleared settings.
        """
        return _engine_call("clear-telegram")

    @protected.get("/api/ntfy", response_model=contracts.NtfyConfig)
    def get_ntfy() -> dict:
        """Return the ntfy settings.

        Returns:
            The server, topic, and whether both are set.
        """
        return _engine_call("ntfy")

    @protected.put("/api/ntfy", response_model=contracts.NtfyConfig)
    def put_ntfy(body: contracts.NtfyInput) -> dict:
        """Save the ntfy settings.

        Args:
            body: The server and topic to save.

        Returns:
            The saved settings.
        """
        return _engine_call("save-ntfy", body.model_dump())

    @protected.delete("/api/ntfy", response_model=contracts.NtfyConfig)
    def delete_ntfy() -> dict:
        """Remove the ntfy topic.

        Returns:
            The cleared settings.
        """
        return _engine_call("clear-ntfy")

    @protected.get("/api/automation", response_model=contracts.AbsenAutomationResponse)
    def get_automation() -> dict:
        """Return the Absen Otomatis screen payload.

        Returns:
            The automation, readiness, scheduler, and today's state.
        """
        return _engine_call("automation")

    @protected.put("/api/automation/clock-in", response_model=contracts.AbsenAutomationResponse)
    def put_clock_in(body: contracts.ClockInUpdate) -> dict:
        """Replace the automatic attendance clock-in time.

        Args:
            body: The new clock-in time.

        Returns:
            The refreshed automation payload.
        """
        return _engine_call("set-clock-in", body.model_dump())

    @protected.put("/api/automation/daily-log", response_model=contracts.AbsenAutomationResponse)
    def put_daily_log(body: contracts.DailyLogUpdate) -> dict:
        """Replace the daily log defaults.

        Args:
            body: The new daily log text.

        Returns:
            The refreshed automation payload.
        """
        return _engine_call("set-daily-log", body.model_dump())

    @protected.get("/api/reminder", response_model=contracts.ReminderResponse)
    def get_reminder() -> dict:
        """Return the Pengingat Otomatis screen payload.

        Returns:
            The reminder channels, run times, and scheduler state.
        """
        return _engine_call("reminder")

    @protected.put("/api/reminder/times", response_model=contracts.ReminderResponse)
    def put_reminder_times(body: contracts.ReminderTimesUpdate) -> dict:
        """Replace the reminder clock times.

        Args:
            body: The new reminder times.

        Returns:
            The refreshed reminder payload.
        """
        return _engine_call("set-reminder-times", body.model_dump())

    @protected.put("/api/reminder/scheduler", response_model=contracts.SchedulerStateResponse)
    def put_reminder_scheduler(body: contracts.SchedulerStateUpdate) -> dict:
        """Register or remove the reminder tasks.

        Args:
            body: Whether the reminder tasks should be enabled.

        Returns:
            The reminder scheduler state.
        """
        return _engine_call("reminder-scheduler", body.model_dump())

    @protected.put("/api/reminder/channel", response_model=contracts.ReminderResponse)
    def put_reminder_channel(body: contracts.ReminderChannelUpdate) -> dict:
        """Enable or disable one reminder channel.

        Args:
            body: The channel to update and whether it should be enabled.

        Returns:
            The refreshed reminder payload.
        """
        return _engine_call("set-channel", body.model_dump())

    @protected.post("/api/reminder/test", response_model=contracts.TestReminderResult)
    def post_test_reminder(body: contracts.TestReminderInput) -> dict:
        """Send a test reminder through one channel.

        Args:
            body: The channel to test.

        Returns:
            The result with ``message`` and ``sent``.
        """
        return _engine_call("test-reminder", body.model_dump())

    @protected.get("/api/scheduler", response_model=contracts.SchedulerStateResponse)
    def get_scheduler() -> dict:
        """Return the attendance task scheduler state.

        Returns:
            The scheduler state.
        """
        return _engine_call("scheduler-status")

    @protected.put("/api/scheduler", response_model=contracts.SchedulerStateResponse)
    def put_scheduler(body: contracts.SchedulerStateUpdate) -> dict:
        """Register or remove the attendance task.

        Args:
            body: Whether the task should be enabled.

        Returns:
            The resulting scheduler state.
        """
        return _engine_call("scheduler", body.model_dump())

    @protected.post("/api/absen/run", response_model=contracts.AbsenRunResult)
    def post_run_absen() -> dict:
        """Run today's attendance now.

        Returns:
            The run result with ``date``, ``message``, and ``sent``.
        """
        return _engine_call("run-absen")

    @protected.post("/api/absen/manual", response_model=contracts.AbsenRunResult)
    def post_manual_absen(body: contracts.ManualAbsenInput) -> dict:
        """Submit today's attendance with manually typed text.

        Args:
            body: The daily log text typed in the manual form.

        Returns:
            The run result with ``date``, ``message``, and ``sent``.
        """
        return _engine_call("submit-manual", body.model_dump())

    @protected.get("/api/dashboard", response_model=contracts.DashboardResponse)
    def get_dashboard() -> dict:
        """Return the Ringkasan screen payload.

        Returns:
            Today's status, the period summary, recent days, and readiness.
        """
        return _read_call("dashboard")

    @protected.get("/api/calendar", response_model=contracts.CalendarResponse)
    def get_calendar(period: str = Query(default="")) -> dict:
        """Return the Riwayat calendar for one period.

        Args:
            period: Period start date in ``YYYY-MM-DD`` format, or empty for the
                active period.

        Returns:
            The active period, every period label, and the day rows.
        """
        extra = ["--period", period] if period else []
        return _read_call("calendar", extra)

    @protected.get("/api/curriculum", response_model=contracts.CurriculumResponse)
    def get_curriculum() -> dict:
        """Return the internship curriculum.

        Returns:
            The curriculum periods and their materials.
        """
        return _read_call("curriculum")

    @protected.get("/api/profile", response_model=contracts.MagangHubProfile)
    def get_profile() -> dict:
        """Return the participant's profile.

        Returns:
            The authenticated participant's profile.
        """
        return _read_call("me")

    @protected.get("/api/reports", response_model=list[contracts.MonthlyReport])
    def get_reports() -> list[dict]:
        """Return the monthly mentor evaluations.

        Returns:
            The monthly reports.
        """
        return _read_call("reports")

    @protected.get("/api/stipend", response_model=contracts.StipendResponse)
    def get_stipend(period: str = Query(default="")) -> dict:
        """Return the allowance claims and readiness.

        Args:
            period: Period start date in ``YYYY-MM-DD`` format, or empty for
                every claim plus the current period readiness.

        Returns:
            The claims and the next claim's readiness.
        """
        extra = ["--period", period] if period else []
        return _read_call("stipend", extra)

    app.include_router(protected)

    if FRONTEND_DIST.is_dir():
        app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

        @app.get("/{path:path}")
        def serve_frontend(path: str) -> FileResponse:
            """Serve the built single-page frontend.

            Args:
                path: Requested asset path.

            Returns:
                The requested file, or the SPA entry point.

            Raises:
                HTTPException: With status 404 when the SPA entry is missing.
            """
            candidate = _static_candidate(path)
            if candidate is not None:
                return FileResponse(candidate)
            index = FRONTEND_DIST.resolve() / "index.html"
            if not index.is_file():
                raise HTTPException(status_code=404, detail="Halaman tidak ditemukan.")
            return FileResponse(index)

    return app


app = create_app()
