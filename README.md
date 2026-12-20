# 9rh

A terminal coding agent for local repositories, built for [9router](https://github.com/decolua/9router) and any OpenAI-compatible endpoint.

![9rh finishing a one-shot task: tool calls, receipts digest, and summary](docs/img/task-run.png)

## What it does

- **Works in your repo**: one-shot tasks or a REPL, with file and shell tools confined to the working directory (macOS `sandbox-exec` for commands when available).
- **Receipts every turn**: files changed with net +/- counts, commands with pass/fail, duration, and tokens, computed from tool results rather than the model's own report.
- **Any backend**: 9router for combo chains and its dashboard, or direct to OpenAI, OpenRouter, Ollama, or LM Studio. Auto-detected, overridable per run.
- **Undo and replay**: `/rewind` restores the workdir to before a turn; `/replay` plays a recorded run back through the TUI; each turn also writes an HTML run report.
- **Team mode**: `/team <task>` or `--orchestrate` runs architect, implementer, security audit, test strategist, and reviewer roles with live lanes.
- **Desktop app**: `desktop/` holds an Electron workbench that runs sessions side by side and administers the local 9router.

![REPL model picker with one column per provider](docs/img/repl-model-picker.png)

## Quick start

Needs Node.js 18 or newer. 9rh is not on npm; install the tarball from the [latest release](https://github.com/jergensturdley/9rh/releases/latest) or build from source:

```sh
npm install -g ./9rh-1.0.0.tgz          # from a release
# or
git clone https://github.com/jergensturdley/9rh.git && cd 9rh
npm install && npm run build && npm link
```

With 9router running (`npm install -g 9router && 9router`, then add a provider at `http://127.0.0.1:20128/dashboard`):

```sh
9rh --doctor
9rh "summarize this repository"
9rh --repl
```

Without 9router, point it at any OpenAI-compatible endpoint:

```sh
OPENAI_API_KEY=sk-... 9rh --model gpt-4o-mini "fix the failing tests"
9rh --provider=ollama --model llama3.1:8b "explain src/index.ts"
```

## Documentation

| Page | Scope |
|------|-------|
| [Getting started](docs/getting-started.md) | Install, 9router setup, first runs |
| [CLI reference](docs/cli.md) | Flags, env vars, continuation, parallel tool calls |
| [Backends](docs/backends.md) | Router vs direct mode, auto-detection, provider presets |
| [REPL and session UX](docs/repl.md) | Slash commands, receipts, ledger, `ask_user`, team pipeline, `/rewind`, `/replay`, run reports, data layout |
| [Agent tools and sandbox](docs/tools-and-sandbox.md) | Built-in tools, CodeGraph tools, path and process isolation |
| [Desktop app](docs/desktop.md) | Electron workbench, 9router console, security posture |
| [Programmatic API](docs/api.md) | Library exports, spec-driven mode, run visualization |
| [Replay and repair](docs/replay-and-repair.md) | Event logs, divergence detection, checkpoints, error taxonomy |
| [Development](docs/development.md) | Build, tests, repo layout, regenerating screenshots |

Design notes and plans live in [docs/design](docs/design) and [docs/superpowers](docs/superpowers).

## Tests

```sh
npm test                 # Jest suite for the CLI and engine
cd desktop && npm install && npm test   # Vitest suite for the desktop app
```

## License

[MIT](LICENSE)
