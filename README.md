# auto-absen

MagangHub attendance automation with a local desktop Panel.

## Layout

```
auto-absen/
├── backend/    Python engine and local Panel API
├── frontend/   React interface served by the Panel
```

## Requirements

- Python 3.12 with `uv`
- Node.js 20 or newer

## Development

```
uv sync
uv run pytest
```

See `backend/README.md` for the engine commands and `AGENTS.md` for conventions.
