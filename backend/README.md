# magangkit-backend

Attendance engine and the local App API. This is the technical reference for the
Python half of MagangKit. For what the product does, see the
[root README](../README.md).

## Requirements

- Python 3.12 with `uv`. Mirrors the workspace `pyproject.toml`.

Run commands from the repository root (the workspace root) unless noted otherwise.

## Layout

```
backend/
├── app/        engine core
│   ├── actions.py     App-facing JSON actions; the frontend contract lives here
│   ├── commands.py    CLI command handlers and engine orchestration
│   ├── scheduler.py   Windows Task Scheduler integration (schtasks, PowerShell)
│   ├── state.py       persisted app state (app-state.json)
│   ├── channels.py    notification channel registry (Telegram, ntfy, Windows)
│   ├── api/           MagangHub HTTP client
│   ├── auth/          SSO login and OS-keyring credentials
│   ├── models/        attendance, development, and holiday models
│   └── utils/         time, logging, network, toast, errors
├── server/     FastAPI App API; shells out to main.py, never imports app/
├── scripts/    engine build, commit-message, and frontend-lint hooks
├── tests/      engine and server tests
└── main.py     the single CLI entry point
```

## Setup

```
uv sync
```

`uv sync` installs the workspace and the `dev` dependency group. Copy `.env.example`
to `.env` for local defaults; values are read by `app/config.py`.

## Commands

```
uv run python backend/main.py absen
uv run python backend/main.py status
uv run python backend/main.py history
uv run python backend/main.py calendar
uv run python backend/main.py dashboard
uv run python backend/main.py remind
uv run python backend/main.py me
uv run python backend/main.py curriculum
uv run python backend/main.py reports
uv run python backend/main.py stipend
uv run python backend/main.py doctor
```

Pass `--dry-run` with `absen` to print the payload without sending it, `--days`
with `status` or `history`, `--period` with `calendar` or `stipend`, and `--json`
with any reading action for machine-readable output.

## App API

The App API is a FastAPI app in `server/`. It never imports the engine; a small pool
of persistent `main.py worker` subprocesses runs every read and write, so the JSON
contract lives in one place without paying interpreter startup and SSO login on
every request.

```
uv run uvicorn server.main:app --host 127.0.0.1 --port 8000
```

Each worker reads one JSON request per line and answers with one JSON line. App
actions use `{"kind": "api", "action": ..., "payload": ...}`; reading actions
(`dashboard`, `calendar`, `curriculum`, `me`, `reports`, `stipend`, `history`) use
`{"kind": "read", "action": ..., "extra": [...]}`. The access token is cached in the
OS keyring and shared across workers, and one exclusive lock serializes logins so
only a single worker authenticates at a time.

During development, `bun run --cwd=frontend dev` proxies `/api` to
`http://127.0.0.1:8000`, so the frontend talks to the running App API.

## Desktop entry

`main.py app` boots the desktop server (`server/desktop.py`). The Tauri shell starts
it, waits for the bound port from `--port-file`, and opens a window on it. The frozen
build runs the same entry point directly.

## Building the sidecar

```
uv run --directory backend python scripts/build_engine.py
```

This builds the frontend, then runs PyInstaller against `backend/pyinstaller.spec`,
producing `backend/dist/magangkit-engine/`. The Tauri shell bundles that directory as
an external binary. Pass `--skip-frontend` to reuse an existing `frontend/dist`.

## Testing and quality

```
uv run pytest
uv run ruff check
uv run ruff format
```

Ruff covers `backend/` and the tests; the Google docstring convention is enforced
for the engine and relaxed under `tests/`.

## Conventions

Identifier casing, docstrings, layering, and commit rules live in
[AGENTS.md](../AGENTS.md). In short: `snake_case`, Google docstrings on public code,
the App API never imports the engine, and user-facing copy stays Indonesian.
