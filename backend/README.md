# auto-absen-backend

Attendance engine and the local App API.

## Layout

```
backend/
├── app/        engine core (actions, commands, scheduler, state, auth, models, utils)
├── server/     FastAPI App API; shells out to main.py, never imports app/
├── scripts/    commit-message and frontend-lint hooks
├── tests/      engine and server tests
└── main.py     the single CLI entry point
```

## Commands

```
uv run python main.py absen
uv run python main.py status
uv run python main.py history
uv run python main.py remind
uv run python main.py me
uv run python main.py curriculum
uv run python main.py reports
uv run python main.py stipend
uv run python main.py doctor
```

Pass `--dry-run` with `absen` to print the payload without sending it, `--days`
with `status` or `history`, `--period` with `stipend`, and `--json` with any
reading action for machine-readable output.

## App API

The App API is a FastAPI app in `server/`. It never imports the engine; a small
pool of persistent `main.py worker` subprocesses runs every read and write, so
the JSON contract lives in one place without paying interpreter startup and SSO
login on every request.

```
uv run uvicorn server.main:app --host 127.0.0.1 --port 8000
```

Each worker reads one JSON request per line and answers with one JSON line.
App actions use `{"kind": "api", "action": ..., "payload": ...}`; reading
actions (`dashboard`, `calendar`, `curriculum`, `me`, `reports`, `stipend`) use
`{"kind": "read", "action": ..., "extra": [...]}`. The access token is cached in
the OS keyring and shared across workers, and one exclusive lock serializes
logins so only a single worker authenticates at a time.

During development, `bun run --cwd=frontend dev` proxies `/api` to
`http://127.0.0.1:8000`, so the frontend talks to the running App API.

