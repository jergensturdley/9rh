# Development

```sh
npm install
npm run build
npm test
```

- `npm run build` compiles TypeScript to `dist/` and marks `dist/index.js` executable.
- `npm run dev` runs the CLI through `ts-node`.
- `npm start` runs the compiled CLI from `dist/index.js`.
- `npm test` runs the Jest suite. Worktree-exclusion patterns in `jest.config.ts` are anchored to `<rootDir>`, so the suite runs both from the repo root (agent worktrees under `.claude/worktrees/` are excluded) and from inside such a worktree.
- `npm pack` builds the installable tarball attached to GitHub releases (`dist/`, `scripts/`, `README.md`, `LICENSE`).

The desktop app has its own `package.json` and Vitest suite; see [desktop.md](desktop.md).

## Layout

| Path | Contents |
|------|----------|
| `src/` | CLI entry (`index.ts`), agent loop, tools, TUI, backends, orchestrator, replay, repair, sandbox |
| `src/__tests__/`, `src/*/__tests__/` | Jest tests |
| `desktop/` | Electron workbench and 9router console ([desktop.md](desktop.md)) |
| `skills/` | Project-local agent skills (planning, TDD, debugging, code review). 9rh discovers `<workdir>/skills/` when run inside this repo; they are not part of the npm package |
| `scripts/` | `postinstall.cjs` (runs `9rh init --quiet` after a package install; `NINE_RH_SKIP_POSTINSTALL=1` skips it) and `perf-check.cjs` (benchmark harness) |
| `docs/` | User docs; `docs/design/` and `docs/superpowers/` hold design notes, specs, and plans |
| `docs/demo/` | Mock backend and scripts that produce the screenshots in `docs/img/` |

## Screenshots

The README images come from a real 9rh run against a mock OpenAI-compatible server (`docs/demo/mock-openai.mjs`), with a throwaway `HOME` and a tiny demo project. No real key, model, or 9router is involved.

```sh
npm run build
sh docs/demo/record.sh /tmp/demo-caps     # writes task.raw and picker.raw
```

Then, from a scratch directory with `playwright-core` and `@xterm/xterm` installed:

```sh
node <repo>/docs/demo/render.mjs /tmp/demo-caps/task.raw <repo>/docs/img/task-run.png 110 44 "9rh: one-shot task"
node <repo>/docs/demo/render.mjs /tmp/demo-caps/picker.raw <repo>/docs/img/repl-model-picker.png 100 26 "9rh --repl"
```

`render.mjs` replays the raw terminal capture through xterm.js in headless Chrome (`CHROME_PATH` overrides the binary).

## Notes

- This package uses NodeNext module resolution and ESM imports.
- When authoring internal TypeScript files, imports use `.js` extensions.
- 9router native endpoints live under `/api/*`; model completion traffic goes through `/v1/*`.
- In direct mode, the model registry comes from `${baseURL}/models` (OpenAI-compatible). Custom endpoints must implement this for `/models` and `/switch` to work.
