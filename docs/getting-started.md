# Getting started

9rh is a coding agent for local repositories. It runs one-shot tasks or an interactive REPL, and its tools are sandboxed to the working directory you point it at.

9rh talks to a **backend** for its model traffic. Two backends ship today:

- **Router** (default): routes through [9router](https://github.com/decolua/9router), giving you combo chains, the dashboard, and `/api/*` diagnostics.
- **Direct**: talks straight to any OpenAI-compatible endpoint (OpenAI, OpenRouter, Ollama, LM Studio, etc.) with no local proxy required.

The backend is auto-detected at startup and can be overridden per-invocation. See [Backends](backends.md).

## What it does

- Runs coding tasks against a local working directory.
- Streams agent thoughts, tool calls, and tool results in the terminal.
- Uses 9router's OpenAI-compatible API for completions (in router mode) and native REST API for diagnostics and slash commands.
- Caches 9router configuration briefly during REPL sessions so slash menus and model pickers stay responsive.

## Install

9rh is not published to npm. Install it from a [release](https://github.com/jergensturdley/9rh/releases) tarball:

```sh
npm install -g ./9rh-1.0.0.tgz
9rh --doctor
```

Or from source:

```sh
git clone https://github.com/jergensturdley/9rh.git
cd 9rh
npm install
npm run build
```

To get the `9rh` command on your PATH, link the checkout:

```sh
npm link
9rh --doctor
```

The build script marks `dist/index.js` executable so the linked `9rh` command works correctly on all shells (fish, zsh, bash). Without the link, run the CLI from the repo with:

```sh
node dist/index.js --doctor
```

The `9rh …` examples throughout this document assume the linked command; substitute `node dist/index.js …` if you skipped `npm link`.

## 9router setup

In router mode (the default), 9rh expects 9router at `http://127.0.0.1:20128/v1`.

Install and start 9router separately, then connect at least one provider in the 9router dashboard:

```text
http://127.0.0.1:20128/dashboard
```

Most first-time users should expect to finish setup in the browser. If 9router is not already running, install and start it in another terminal with `npm install -g 9router` and `9router`, open the dashboard, add an API key/provider, then run `node dist/index.js --doctor` or `/refresh`.

In direct mode, 9rh does not require 9router at all; see [Backends](backends.md).

## Quick start

One-shot task:

```sh
9rh "list all TypeScript files in src"
9rh "read package.json and summarize the dependencies"
9rh "write a hello world Express server to src/server.ts"
```

Run against a specific directory and model:

```sh
9rh \
  --dir /path/to/project \
  --model kr/claude-sonnet-4.5 \
  "refactor the auth module to use JWT"
```

Start the REPL:

```sh
9rh --repl
```

Use environment variables instead of flags:

```sh
export NINE_ROUTER_URL=http://127.0.0.1:20128/v1
export NINE_ROUTER_KEY=your-key-from-dashboard
export NINE_ROUTER_MODEL=kr/claude-sonnet-4.5
export NINE_ROUTER_CONTINUATION_MODEL=continuation-heavy

9rh "fix the failing tests"
```

Or skip 9router entirely with direct mode:

```sh
# OpenAI
export OPENAI_API_KEY=sk-...
9rh --model gpt-4o-mini "fix the failing tests"

# OpenRouter via the preset
export OPENROUTER_API_KEY=sk-or-v1-...
9rh --provider=openrouter --model anthropic/claude-3.5-sonnet "fix the failing tests"

# Local Ollama
9rh --provider=ollama --model llama3.1:70b "fix the failing tests"
```
