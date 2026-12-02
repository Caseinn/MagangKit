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

The App API is a FastAPI app in `server/`. It never imports the engine; every
read and write shells out to `main.py`, so the JSON contract lives in one place.

```
uv run uvicorn server.main:app --host 127.0.0.1 --port 8000
```

App actions are reached through `main.py api --api-action <name>` with a JSON
`--input` body. Reading actions (`dashboard`, `calendar`, `curriculum`, `me`,
`reports`, `stipend`) are reached through `main.py <action> --json`.

During development, `bun run --cwd=frontend dev` proxies `/api` to
`http://127.0.0.1:8000`, so the frontend talks to the running App API.

