# magangkit-frontend

React panel and the Tauri desktop shell for MagangKit. This is the technical
reference for the frontend half. For what the product does, see the
[root README](../README.md).

## Requirements

- Bun for install and scripts.
- Rust and the MSVC build tools for the desktop shell (`frontend/src-tauri/`).

## Layout

```
frontend/
├── src/
│   ├── pages/        route components; composition only, no logic
│   ├── components/   presentational components; ui/ holds generated shadcn primitives
│   ├── hooks/        data fetching, mutations, and stateful behavior
│   ├── lib/          pure helpers: API client, formatting, parsing, cn()
│   ├── schemas/      zod schemas
│   └── types/        shared TypeScript types mirroring backend payloads
└── src-tauri/        Rust shell that launches and supervises the engine
```

## Development

Run scripts from the repository root; `--cwd` must follow `run`:

```
bun run --cwd=frontend dev
```

`vite` serves the panel and proxies `/api` to `http://127.0.0.1:8000`, so start the
backend App API first (see [backend/README.md](../backend/README.md)).

## Desktop shell

`src-tauri/` launches the packaged `backend/` engine as a supervised child process,
waits for its loopback port, and opens a window on the API it serves. Build the
engine sidecar before building the shell:

```
bun run --cwd=frontend sidecar
bun run --cwd=frontend desktop:build
```

The build signs updater artifacts, so it needs `TAURI_SIGNING_PRIVATE_KEY` and
`TAURI_SIGNING_PRIVATE_KEY_PASSWORD` set to your own key and password. Keep the
real values out of the repo; use a placeholder in any example.

The installer is written to `frontend/src-tauri/target/release/bundle/nsis/`.

## Quality

```
bun run --cwd=frontend lint
bun run --cwd=frontend format
bun run --cwd=frontend format:check
```

`lint` runs ESLint with `--fix`; `format` runs Prettier with the Tailwind class-sorting
plugin. Both also run in `pre-commit` via `backend/scripts/run_frontend_lint.py`.

## Conventions

File naming (`kebab-case`), layering, shadcn/Phosphor usage, and commit rules live in
[AGENTS.md](../AGENTS.md). In short: keep pages thin, push logic into `lib/` or
`hooks/`, import through the `@/` alias, and never hand-edit `src/components/ui/`.
