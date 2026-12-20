# Backends

A `Backend` in 9rh owns the LLM endpoint, the API key, and model enumeration. Two backends ship today, plus one reserved name:

- **`RouterBackend`**: talks to a running 9router. Default. Exposes 9router's native `/api/*` endpoints for `/providers`, `/combos`, `/keys`, `/router`.
- **`DirectBackend`**: talks to any OpenAI-compatible endpoint directly. No local proxy. Does not expose 9router's `/api/*` endpoints.
- **`EmbeddedBackend`**: _(planned)_ 9rh spawns and supervises 9router as a child process. Reserved; currently falls back to `RouterBackend`.

## Auto-detection

`detectBackend()` resolves the backend at startup using this precedence (first non-empty wins):

1. `--backend=router|direct` CLI flag
2. `NINE_ROUTER_BACKEND` env var
3. `~/.9rh/config.json` → `backend` field
4. Env-var heuristic: `NINE_ROUTER_URL` set → router; `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `OPENROUTER_API_KEY` set without a router URL → direct
5. Reachability probe on `:20128`
6. Last-resort: try to auto-start 9router

For most users, this means "9router is running" → router, and "I have an `OPENAI_API_KEY` but no 9router" → direct. No flags needed.

## Direct-mode provider presets

`--provider=<name>` selects direct mode and fills in the endpoint and key for the common cases:

| Preset | Base URL | API key env var |
|--------|----------|-----------------|
| `--provider=openrouter` | `https://openrouter.ai/api/v1` | `OPENROUTER_API_KEY` |
| `--provider=openai` | `https://api.openai.com/v1` | `OPENAI_API_KEY` |
| `--provider=ollama` | `http://127.0.0.1:11434/v1` | _(none)_ |
| `--provider=lmstudio` | `http://127.0.0.1:1234/v1` | _(none)_ |

Explicit `--direct-url` and `--direct-key` flags win over the preset; the preset wins over `OPENAI_BASE_URL` and the generic key variables. To target a custom proxy, pass `--direct-url` and `--direct-key` directly.

## Mode behavior

- **Router mode**: all slash commands work. `/providers`, `/combos`, `/keys`, `/router` hit 9router's `/api/*` endpoints. Setup wizard is `/setup` (installs/starts 9router).
- **Direct mode**: `/models`, `/switch`, `/status`, `/doctor`, `/sandbox`, `/dir`, `/help`, and `/default-model` all work. `/providers`, `/combos`, and `/keys` answer with a "requires 9router mode" message, and 9rh never sends 9router credentials (CLI token, stored key) to a direct endpoint. `/status` shows the backend, base URL, active model, and workdir. `/doctor` and `--doctor` check that an API key is set and that `${baseURL}/models` answers, without the 9router probes.
