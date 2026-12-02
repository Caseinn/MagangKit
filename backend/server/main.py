"""FastAPI App API.

Serves every endpoint the App frontend calls and, in a packaged build, the
built frontend itself. The API never imports the engine: it shells out through
``server.engine`` to ``backend/main.py``.

A login is required on every launch. The authenticated session lives in memory
only, so restarting the app always starts unauthenticated even though the
Siapkerja credential stays in the OS keyring for the engine to use.
"""

from dataclasses import dataclass
from pathlib import Path

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from server import contracts
from server.engine import EngineError, api_action, read_action

FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"


@dataclass
class Session:
    """The in-memory login state for the current launch."""

    authenticated: bool = False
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


def create_app() -> FastAPI:
    """Build the App application.

    Returns:
        The configured FastAPI app.
    """
    app = FastAPI(title="Auto Absen", version="1.0.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
        allow_methods=["*"],
        allow_headers=["*"],
    )
    session = Session()

    def require_session() -> None:
        """Reject a request unless the app is authenticated for this launch.

        Raises:
            HTTPException: With status 401 when not authenticated.
        """
        if not session.authenticated:
            raise HTTPException(status_code=401, detail="Belum masuk. Silakan login kembali.")

    @app.get("/api/session", response_model=contracts.SessionStatus)
    def get_session() -> dict:
        """Return whether the app is authenticated for this launch.

        Returns:
            The session status with ``authenticated`` and ``username``.
        """
        return {"authenticated": session.authenticated, "username": session.username}

    @app.post("/api/login", response_model=contracts.LoginResult)
    def post_login(body: contracts.LoginRequest) -> dict:
        """Verify a credential against MagangHub and start a session.

        Args:
            body: The username and password submitted from the login form.

        Returns:
            The authenticated name and username.
        """
        result = _engine_call(
            "login",
            {"username": body.username, "password": body.password},
            status_code=401,
        )
        session.authenticated = True
        session.username = result["username"]
        return {"name": result["name"], "username": result["username"]}

    @app.delete("/api/session", response_model=contracts.SessionStatus)
    def delete_session() -> dict:
        """End the current session without removing the stored credential.

        Returns:
            The cleared session status.
        """
        session.authenticated = False
        session.username = ""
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
    def delete_credential() -> dict:
        """Remove the stored Siapkerja credential and end the session.

        Returns:
            The cleared credential status.
        """
        result = _engine_call("clear-credential")
        session.authenticated = False
        session.username = ""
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
            """
            candidate = FRONTEND_DIST / path
            if path and candidate.is_file():
                return FileResponse(candidate)
            return FileResponse(FRONTEND_DIST / "index.html")

    return app


app = create_app()
