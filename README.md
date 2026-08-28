# 9rh

9rh is a coding agent that runs in your terminal against a local repository. Give it a one-shot task or open the REPL; either way its tools are sandboxed to the working directory you point it at. It talks to **9router** when you want combo chains and a dashboard, or **directly** to any OpenAI-compatible endpoint (OpenAI, OpenRouter, Ollama, LM Studio) when you want no local proxy.

## Highlights

- **Local repo agent**: run coding tasks against a selected working directory.
- **Receipts every turn**: each turn ends with a harness-computed digest of files changed with net +/- line counts, commands run with pass/fail, steps, duration, tokens. Sourced from tool results the harness observed, never from the model's self-report.
- **Session ledger**: a persistent cross-turn record behind the dashboard panels and the `/brief` and `/usage` commands (token counts only; no dollar estimates).
- **Team pipeline**: route a task through a multi-role pipeline (architect → implementer → security audit → test strategist → reviewer) with live TEAM lanes in the dashboard and per-role token counts. Explicit entry points only: `/team <task>`, `--orchestrate`, or a visible "run as a team?" prompt on structured-looking tasks.
- **`/rewind` and `/replay`**: turn-level workdir undo (restore files to before any turn) and a flight recorder that re-renders any recorded run through the live TUI.
- **Clarifying questions**: the agent can pause and ask via an arrow-key picker (`ask_user`); in non-interactive runs the default is auto-picked and surfaced as an assumption in the receipts.
- **Pluggable backends**: use 9router for combo chains, or talk straight to OpenAI / OpenRouter / Ollama / LM Studio. Auto-detected from your environment, overridable per-invocation.
- **Interactive REPL**: a fuzzy command palette, arrow-key pickers, and slash commands for models, providers, router status, sandbox status, working directory, setup, and diagnostics.
- **Desktop app**: `desktop/` holds an Electron workbench that runs sessions side by side with the same receipts, rewind, replay, and team lanes, plus a console for the local 9router (providers, combos, keys, models, usage, updates, embedded dashboard). See [Desktop app](#desktop-app).
- **Run reports**: every agent turn writes a self-contained HTML summary of changes made, reasoning, tools used, and tokens used. Linked in the chat, openable via `/report`.
- **Sandbox-aware tools**: file operations are path-checked, symlinks are blocked for file reads/writes, and shell commands use macOS `sandbox-exec` when available with visible `/sandbox` status.
- **Spec, replay, and repair systems**: optional spec-driven task framing, live run visualization, replay logs, checkpoints, error taxonomy, and repair hooks.
- **Programmatic API**: import the agent, its tools, and the visualization, spec, replay, and sandbox modules from the package.

## Quick start

### Option A: with 9router (default)

```sh
git clone https://github.com/jergensturdley/9rh.git
cd 9rh
npm install
npm run build

# In another terminal: install and start 9router
npm install -g 9router
9router
```

Then open the dashboard and connect at least one provider/API key:

```text
http://127.0.0.1:20128/dashboard
```

Then, back in the 9rh checkout:

```sh
node dist/index.js --doctor
node dist/index.js "summarize this repository"
node dist/index.js --repl
```

### Option B: direct mode (no 9router)

Talk straight to any OpenAI-compatible service. No local proxy needed.

```sh
# OpenAI
export OPENAI_API_KEY=sk-...
node dist/index.js "summarize this repository"

# OpenRouter (uses the `--provider=openrouter` preset)
export OPENROUTER_API_KEY=sk-or-v1-...
node dist/index.js --provider=openrouter \
  --model anthropic/claude-3.5-sonnet \
  "summarize this repository"

# Local Ollama
node dist/index.js --provider=ollama --model llama3.1:70b "summarize this repository"
```

See [Backends](#backends) below for the full list and the auto-detection rules.

## Desktop app

`desktop/` holds an Electron app that hosts agent sessions and a 9router console in one window. It imports the `9rh` package for every engine; nothing about agent behavior changes.

```sh
npm install && npm run build   # repo root: the desktop app links dist/
cd desktop
npm install
npm run dev
```

| Page | Contents |
|------|----------|
| Agent | Sessions sidebar, streaming transcript with tool cards and receipts, composer, HUD with GOAL / NOW / SESSION / LAST / TEAM panels, ask-user and approval modals, Stop and Abort, Brief, Skills, Rewind, Diff, run report viewer |
| Router | 9router status with Start, Stop, and Restart, then tabs for providers, combos, API keys, models, usage, updates, a read-only settings summary, and the stock dashboard embedded |
| Router updates | Lists every 9router install on the machine, says which one PATH resolves and what the daemon reports, and updates it. Force update refreshes every install, stops every 9router process, restarts, and verifies the version |
| Replays | Plays a recorded run from `~/.9rh/runs` into a read-only transcript at 1x to 10x |
| Settings | CLI defaults in `~/.9rh/config.json`, app preferences in `~/.9rh/desktop.json`, a backend detection check |

Needs Node 22.12 or newer. If `node_modules/electron/dist` is missing after `npm install` (npm 11), run `node node_modules/electron/install.js` inside `desktop/`. `npm test`, `npm run typecheck`, and `npm run package` (an unpacked build under `desktop/release/`) also run inside `desktop/`. Details: [desktop/README.md](desktop/README.md) and the [Desktop app](docs/full-documentation.md#desktop-app) section of the full documentation.

## Requirements

- Node.js 18+
- One of:
  - **[9router](https://github.com/decolua/9router)** running at `http://127.0.0.1:20128` (default), **or**
  - An **OpenAI-compatible endpoint** with an API key (OpenAI, OpenRouter, Ollama, LM Studio, etc.) when using `--provider` or `--backend=direct`

## Backends

9rh picks a backend at startup using a six-layer precedence:

1. `--backend=router|direct` flag (explicit override)
2. `NINE_ROUTER_BACKEND` env var
3. `~/.9rh/config.json` → `backend` setting
4. Env-var heuristic: `NINE_ROUTER_URL` set → router; `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `OPENROUTER_API_KEY` set without a router URL → direct
5. Reachability probe on `:20128`
6. Last-resort: try to auto-start 9router

For direct mode, `--provider=<name>` is a shortcut for the common cases:

| Provider | Base URL | API key from env |
|----------|----------|------------------|
| `--provider=openrouter` | `https://openrouter.ai/api/v1` | `OPENROUTER_API_KEY` |
| `--provider=openai` | `https://api.openai.com/v1` | `OPENAI_API_KEY` |
| `--provider=ollama` | `http://127.0.0.1:11434/v1` | _(none)_ |
| `--provider=lmstudio` | `http://127.0.0.1:1234/v1` | _(none)_ |

For custom endpoints, pass `--direct-url` and `--direct-key` directly. The provider flag never overrides an explicit `--direct-url`.

Slash commands that depend on 9router's native `/api/*` endpoints (`/providers`, `/combos`, `/keys`, `/router`) are automatically disabled in direct mode with a "requires 9router mode" message. `/models`, `/switch`, `/status`, `/doctor`, `/sandbox`, `/dir`, and `/help` all work in both modes.

## Common slash commands

Type `/` in the REPL to open the fuzzy command palette (↑↓ focus, Enter runs, Tab completes). The full list lives under `/help`; the ones you'll reach for first:

| Command | Mode | Description |
|---------|------|-------------|
| `/models [filter]` | both | List available models |
| `/switch <model>` | both | Change the active model |
| `/brief` | both | Session brief: goal, turns, files touched, commands, tokens |
| `/usage` | both | Token usage per turn (with a per-role breakdown for team runs) |
| `/team <task>` | both | Run a task through the multi-role team pipeline |
| `/rewind` | both | Restore the workdir to before a chosen turn (files only) |
| `/replay [speed]` | both | Re-render a recorded run through the TUI at adjustable speed |
| `/quiet [on\|off]` | both | Hide live thinking narration (receipts and summary unaffected) |
| `/last [n]` | both | Reprint the full output of a recent tool result |
| `/status` | both | Show backend, health, active model, working directory |
| `/doctor` | both | Diagnose connectivity and configuration |
| `/report [open]` | both | Show the path of the most recent run report; `/report open` launches it in the default browser |
| `/sandbox` | both | Show command isolation backend status |
| `/dir [path]` | both | Show or change working directory |
| `/help` | both | List all slash commands |
| `/router` | router | Show cached 9router configuration summary |
| `/refresh` | router | Reload cached 9router configuration |
| `/providers` | router | List 9router provider connections |
| `/combos` | router | List 9router fallback chains |
| `/keys` | router | List 9router API keys |
| `/setup` | router | Install and start 9router if not already running |

## Documentation

Full setup, CLI options, REPL commands, sandbox notes, replay, repair, the desktop app, programmatic API, and the backend abstraction live in:

- [Full documentation](docs/full-documentation.md)

## Development

```sh
npm install
npm run build
npm test
```

## License

No license has been declared for this repository.
