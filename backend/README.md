# auto-absen-backend

Attendance engine and the local Panel API.

## Layout

```
backend/
├── app/        engine core (commands, auth, models, utils)
├── server/     FastAPI Panel API; shells out to main.py, never imports app/
├── scripts/    scheduler registration and tooling helpers
├── tests/      engine and server tests
├── main.py     the single CLI entry point
```

## Commands

```
uv run python main.py absen
uv run python main.py status
uv run python main.py remind
uv run python main.py doctor
```

Every command accepts `--dry-run`, and `status` accepts `--days`.
