# AGENTS.md

## Scope

This file governs every agent working in this repository. It applies to the whole tree: `backend/` (engine and Panel API), `frontend/` (Panel interface), scripts, and tests.

## Repository Layout

```
auto-absen/
├── backend/    Python engine, local Panel API, scheduler scripts, tests
└── frontend/   React interface served by the Panel
    └── src-tauri/   Tauri desktop shell that launches and supervises the engine
```

The two halves are separate programs with separate toolchains. A change belongs to one half unless it deliberately crosses the boundary.

`frontend/src-tauri/` is the desktop shell. It is Rust rather than React, launches the packaged `backend/` engine as a supervised child process, and opens a window on the API it serves. Treat it as its own concern: a change to the shell is a separate commit from a change to the React interface.

## Conventions

### Comments

- Do not write inline comments. Express intent through clear names, small functions, and docstrings or JSDoc.
- A comment that restates the code is forbidden. A comment that explains a non-obvious external constraint belongs in a docstring or in `docs/`.
- Never leave commented-out code behind.

### Design Principles

- **SOLID**: keep each module to a single responsibility, depend on interfaces (seams) instead of concrete I/O, and keep implementations substitutable.
- **DRY**: extract shared behavior once it appears a second time; never copy-paste a block that already exists elsewhere.
- **KISS**: choose the simplest design that satisfies the requirement. Do not add abstraction for a single caller, configuration for a value that never changes, or an option nobody asked for.

### Language

- User-facing copy is Indonesian mixed with established English terms: keep English for product and technical vocabulary the user already sees in the portal or the Panel, such as `login`, `token`, `scheduler`, `dashboard`, `history`, `settings`, and status values like `PRESENT`, `APPROVED`, `ON_LEAVE`.
- Log tags stay English: `[OK]`, `[FAIL]`, `[SKIP]`, `[WARN]`, `[REMIND]`.
- Keep Indonesian day names as accepted input and as display text.

---

## Backend

Everything under `backend/`.

### Naming

- Use `snake_case` for every identifier the language allows: modules, functions, variables, parameters, and test names.
- Use `snake_case` for Python files and directories.
- JSON request and response fields use `snake_case`.
- Keep framework-mandated names as FastAPI requires them (path operation functions, HTTP method names).

### Docstrings

Follow the Google Style Docstring convention for every public module, class, and function.

Correct:

```python
def register_task(clock_in_time: str, run_when_logged_on: bool) -> bool:
    """Register the daily attendance task in the OS scheduler.

    Args:
        clock_in_time: Clock-in time in ``HH:MM`` 24-hour format.
        run_when_logged_on: Restrict the task to the logged-on user session.

    Returns:
        ``True`` when the task is registered and verified, ``False`` otherwise.

    Raises:
        OSError: When the scheduler CLI is missing or rejects the request.
    """
```

- Document every parameter with `Args:`.
- Document the return value with `Returns:` whenever the function returns a value.
- Document raised exceptions with `Raises:` whenever the function raises.
- Omit sections that do not apply instead of writing `None`.

Incorrect, because it restates names and types:

```python
def register_task(clock_in_time: str, run_when_logged_on: bool) -> bool:
    """Register a task.

    Args:
        clock_in_time: The clock_in_time value.
        run_when_logged_on: The run_when_logged_on value.

    Returns:
        The result.
    """
```

### Toolchain

- Target Python 3.12 with `uv` as the toolchain.
- Keep the core dependency footprint minimal; declare every backend dependency in `backend/pyproject.toml`.
- The Panel API lives in `backend/server/` and never imports the engine. Every engine action is a subprocess of `backend/main.py`.

### Formatting

- `ruff check` and `ruff format` run from the repository root; they cover `backend/`.
- Do not hand-format Python; let the formatter decide.

---

## Frontend

Everything under `frontend/`.

### Naming

- Use `kebab-case` for every file and directory: `attendance-status-card.tsx`, `use-attendance-status.ts`, `api-client.ts`.
- Export React components in `PascalCase` from their `kebab-case` files; the file name and the export never share casing.
- Use `camelCase` for hooks, functions, variables, and props, as TypeScript convention requires.
- Use `PascalCase` for types, interfaces, and enums.
- Name hooks after what they expose: `useAttendanceStatus`, `useRunAttendance`.

### Comments

- Do not write inline comments. Express intent through clear names, small functions, and JSDoc where needed.
- Write JSDoc only for exported functions, hooks, and components whose contract is not obvious from the signature. Keep it to one short summary line; add `@param` or `@returns` only when the name and types do not already say it.
- Do not document trivial props, self-explanatory wrappers, or re-exported primitives.
- Never leave commented-out code behind.

Correct:

```ts
/** Returns the attendance status for a given ISO date. */
export function useAttendanceStatus(date: string): AttendanceStatus { ... }
```

Incorrect, because it restates names and types:

```ts
/**
 * Gets the attendance status.
 * @param date - The date.
 * @returns The attendance status.
 */
export function useAttendanceStatus(date: string): AttendanceStatus { ... }
```

### Components and Primitives

- Build UI from **shadcn** primitives. Add them with `bunx --bun shadcn@latest add <name>`, which writes into `src/components/ui/`.
- Treat `src/components/ui/` as generated: never hand-edit a primitive. Restyle it through Tailwind tokens in `src/index.css` or wrap it in a component under `src/components/`.
- Compose application-specific components in `src/components/` from primitives; do not fork a primitive to adjust one screen.

### Icons

- Use **Phosphor** icons (`@phosphor-icons/react`) exclusively.
- Do not import icons from another icon set, and do not hand-draw SVGs for UI glyphs.

### Thin Pages

- A page or route component only composes. It renders layout, wires hooks, and passes props down.
- A page must not contain business rules, parsing, formatting, validation, or direct network calls.
- A page must not hold more than trivial local UI state such as a dialog toggle.

### Layering

Place every piece of logic in the layer that owns it:

| Layer | Owns |
| --- | --- |
| `src/pages/` or `src/routes/` | Composition only; no logic |
| `src/components/` | Reusable presentational components; props in, markup out |
| `src/components/ui/` | shadcn primitives; generated, never hand-edited |
| `src/hooks/` | Data fetching, mutations, subscriptions, and any stateful behavior |
| `src/lib/` | Pure functions: formatting, parsing, validation, API client, `cn()` |
| `src/types/` | Shared TypeScript types and contracts mirroring the backend payloads |

- Push logic down: when a page grows a helper, move it to `lib/`; when it grows state, move it to `hooks/`.
- Keep `lib/` pure and free of React. Keep `hooks/` free of markup.
- Import through the `@/` alias, never through long relative paths.

### Styling

- Use Tailwind utility classes with shadcn primitives.
- Put conditional class merging through `cn()` from `@/lib/utils`.
- Do not write raw CSS for anything Tailwind can express; extend `src/index.css` only for tokens.

### Toolchain

- Target the versions pinned in `frontend/package.json`; use `bun` for install and scripts.
- Run package scripts from the repository root with `bun run --cwd=frontend <script>`; the `--cwd` flag must follow `run`, not precede it.
- `bun run lint` runs ESLint with `--fix`; `bun run format` runs Prettier with the Tailwind class-sorting plugin.
- ESLint enforces import and object ordering through `perfectionist`. Do not fight it by hand; run `--fix`.
- Both tools run in `pre-commit` via `backend/scripts/run_frontend_lint.py`.

---

## Testing

- Treat the test suite as the safety net. A change that breaks an assertion about user-facing text requires a deliberate, one-to-one retranslation, never a weakened assertion.
- Run the suite with `uv run pytest` before reporting work as done.
- Add a test for every new behavior and every regression you fix.

## Git

### Commit Shape

- Write the subject as `<prefix>: <2-6 word description>`; keep it at or under 72 characters total.
- The subject is the entire message. Do not add a body, trailers, or bullet lists.
- Write the description in the imperative mood.

### Prefixes

| Prefix | Use for |
| --- | --- |
| `feat` | New user-visible behavior |
| `fix` | A correction to existing behavior |
| `test` | Test-only changes |
| `docs` | Documentation only |
| `refactor` | Behavior-preserving restructure |
| `chore` | Tooling, dependencies, scaffolding |
| `perf` | A change made for speed or memory |
| `build` | Build, packaging, or CI configuration |

### Committing In Chunks

- When a change touches many files, do not commit them all at once. Split the work into commits that each hold one concern.
- Order the chunks so every commit leaves the tree working: foundations first, then the feature built on them, then the tests and docs that describe it.
- Keep each chunk reviewable on its own; a reviewer must be able to understand it without reading the other chunks.
- Name each chunk with the prefix that matches its concern, not `feat` by default.
- A change that spans both halves of the repository is two commits: one for `backend/`, one for `frontend/`.

### Before Committing

- Stage only the files that belong to the current chunk.
- Never commit secrets, `.env`, or anything from a credential store.
