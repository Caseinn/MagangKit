# auto-absen-backend

Attendance engine and the local Panel API.

## Layout

```
backend/
├── app/        engine core (commands, auth, models, utils)
├── server/     FastAPI Panel API; shells out to main.py, never imports app/
├── scripts/    scheduler registration and tooling helpers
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
