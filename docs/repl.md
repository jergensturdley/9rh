# REPL and session UX

## REPL slash commands

| Command | Mode | Description |
|---------|------|-------------|
| `/help` | both | List slash commands |
| `/status` | both | Backend, health, active model, working directory |
| `/models [filter]` | both | List available models |
| `/switch <model>` | both | Change the active model for the current REPL session |
| `/default-model <model>` | both | Persist the startup model for future 9rh runs |
| `/dir [path]` | both | Show or change the working directory |
| `/sandbox` | both | Show command sandbox/isolation backend status |
| `/doctor` | both | Diagnose connectivity and configuration |
| `/clear` | both | Clear the terminal |
| `/router` | router | Show a cached 9router configuration summary |
| `/refresh` | router | Clear and reload cached 9router configuration |
| `/providers` | router | List configured 9router provider connections |
| `/combos` | router | List 9router fallback combos |
| `/keys` | router | List configured 9router API keys |
| `/setup` | router | Install and start 9router if needed |
| `/report [open]` | both | Show the path of the most recent run report; `/report open` launches it in the default browser |
| `/brief` | both | Session brief: goal, turns, files touched, commands run, token totals |
| `/usage` | both | Token usage per turn and session total; team turns get a per-role breakdown |
| `/team <task>` | both | Run a task through the multi-role team pipeline (see [Team pipeline](#team-pipeline)) |
| `/rewind` | both | Restore the workdir to before a chosen turn, files only (see [/rewind](#rewind-turn-level-workdir-undo)) |
| `/replay [speed]` | both | Re-render a recorded run through the live TUI (see [/replay](#replay-flight-recorder)) |
| `/quiet [on\|off\|status]` | both | Toggle live thinking narration in the transcript (dashboard, receipts, and final summary unaffected) |
| `/last [n]` | both | Reprint the full output of a recent tool result (1 = most recent), which makes the 6-line preview cap safe instead of lossy |
| `/skills [list\|reload]` | both | List local agent skills from `~/.9rh/skills` |
| `/allow-skill-install [on\|off]` | both | Toggle the `install_skill` policy for this session |

Typing `/` opens a fuzzy command palette: type to filter, ↑/↓ to focus, Enter runs the focused command, Tab completes it (with argument hints shown per command), Esc cancels. `/models`, `/switch`, `/team`-suggestion, `/rewind`, and `/replay` use a shared arrow-key picker (↑/↓, PgUp/PgDn, mouse wheel, Enter selects, Esc cancels).

When more than one provider serves models and the terminal is at least 64 columns wide, the `/models` and `/switch` pickers show **one column per provider** (grouped by `owned_by`, falling back to the id prefix): ←/→ or Tab switches provider, ↑/↓ moves within one, and the provider prefix is dropped from ids inside its own column. Narrow terminals and single-provider catalogs keep the flat list.

The REPL also **polls the model catalog in the background** (every 30 seconds; `NINE_RH_MODEL_POLL_MS` overrides the interval, `0` disables). When models appear or disappear (a provider connected or dropped on the router side), a one-line notice prints between turns: `⟳ model catalog changed: +2 (kr/x, kr/y) (/models to browse)`. Polling stays quiet while a task or picker owns the terminal, and a failed or empty fetch is skipped rather than reported as a mass removal. `/models` and `/refresh` remain the manual paths.

9router configuration reads for `/models`, `/providers`, `/combos`, `/keys`, `/router`, and the model picker are cached briefly within the current REPL session. Run `/refresh` after changing providers, API keys, combos, or model settings in the 9router dashboard.

## Session UX

The terminal session is built around one rule: report only what the harness observed. Files written, commands run, and tokens spent are rendered as fact; the model's prose renders below them.

### Receipts digest

Every turn ends with a boxed digest computed entirely from tool results and stream metadata (never from the model's self-report):

```
╔══════════════════════════════════════════════╗
║ ✓ done · 3m 42s · 6 steps · 12.4k↑ 3.1k↓ tok ║
║ goal   fix flaky retry test                  ║
║ files  src/backends/router.ts  +18 −4        ║
║ ran    ✓ npm test                            ║
║ assume ⚠ picked "vitest" (ask_user default)  ║
╚══════════════════════════════════════════════╝
```

File lines show net +/- line counts (first-seen before vs last-seen after, so a file edited five times shows one honest delta). `assume` lines list defaults the harness picked when nobody answered an `ask_user` call, so silent decisions stay visible.

### Session ledger

A per-session, append-only record accumulates across turns: goals and outcomes, files touched, commands run, and token usage. It feeds the dashboard's GOAL / SESSION / LAST panels, the receipts digest, `/brief` (turn-by-turn summary), and `/usage` (per-turn token table). Token counts only: 9rh is multi-backend, so it shows no dollar estimates anywhere.

### Clarifying questions (`ask_user`)

The agent has an `ask_user` tool for decisions only the user can make. In a TTY the agent loop pauses and the question renders as an arrow-key picker (options first, recommended default on top, optional free-text escape). In non-interactive sessions the first option is auto-selected and recorded as an **assumption** in the turn digest. The system prompt directs the agent to ask up to 3 clarifying questions upfront on ambiguous tasks and to confirm before destructive actions.

### Team pipeline

`Orchestrator.orchestrate()` runs a multi-role pipeline: **architect → implementer → security audit (risk-gated) → test strategist (task-gated) → reviewer loop** (up to 2 revision rounds), with plan/test-strategy caching and conflict resolution.

Three explicit ways in, with no silent keyword routing:

- `/team <task>` in the REPL
- `--orchestrate` on the CLI
- accepting the suggestion prompt: tasks that look structured (mention plan/design/audit/architect/implement) get a visible "This looks multi-step. Run it as a team?" picker; the streaming agent stays the default, and non-interactive sessions never escalate

Pipeline progress streams through the same event channel as normal runs: role transitions render as `─── architect ───` transcript sections, and the dashboard shows a **TEAM panel** while the pipeline is active, with one lane per role with a status icon (`⚙` active, `✓` done, `⊘` skipped, `↻` cache hit), live elapsed time, and per-role token counts. Team turns close with a normal receipts digest, and `/usage` shows a `└ role` breakdown under the turn.

### `/rewind`: turn-level workdir undo

The ledger retains each turn's raw before/after file-change records (as observed by the harness, capped at 32KB per side). `/rewind` opens a picker over completed turns; selecting "before turn N" walks turns newest→N and restores every recorded change to its pre-turn content, deleting files that a rewound turn created.

Safety rules:

- records truncated at capture time are **skipped** (a truncated restore would corrupt the file)
- files whose current on-disk content no longer matches the recorded post-turn state are **skipped**; rewind never clobbers edits it didn't see
- paths outside the working directory are refused

Conversation history is unchanged: this is a files-only undo, not a conversation fork.

### `/replay`: flight recorder

Every CLI run records its event stream (LLM requests/responses, tool calls and results, checkpoints, all redacted before write) to `~/.9rh/runs/run-<runId>.jsonl`. `/replay` lists recorded runs newest-first, and re-renders the chosen log through the live TUI renderer: iteration headers, tool calls, result previews, and thinking snapshots play back paced by the recorded timestamps (default x2 speed, single gaps capped at 400ms; `/replay 5` plays at x5). Esc or `q` stops playback.

Replay through the TUI is a **pure re-render**: no tools are executed and no LLM is called. (Programmatic re-execution with divergence detection is a separate facility; see [Replay System](replay-and-repair.md#replay-system).)

### Data layout

Everything the harness writes for itself lives under one home, never the current working directory:

| Path | Contents |
|------|----------|
| `~/.9rh/last-run.html` | Most recent run report (or `~/.9rh/reports/` with `keepReports`) |
| `~/.9rh/runs/` | Recorded run event logs (`/replay` reads these) |
| `~/.9rh/snapshots/` | Per-iteration agent-state snapshots (checkpoint restore) |
| `~/.9rh/logs/incidents/` | Repair-system incident reports |
| `~/.9rh/config.json` | Persisted defaults (model, provider, report path) |
| `~/.9rh/skills/` | Installed agent skills |
| `~/.9rh/desktop.json` | Desktop app state: recent workdirs, last model and backend choice, window bounds, preferences |

Set `NINE_RH_HOME` to relocate the whole tree (the test suite points it at a tmpdir).

## Run reports

Every agent turn writes a self-contained HTML summary of the run: what the model reasoned about, which tools it called (with args, output, duration, errors), which files it changed (with before/after diffs), how many tokens it used, and any errors or repairs that happened along the way.

When a run completes, the TUI prints the report path as a `file://` link in the chat:

```
  report: file:///Users/you/.9rh/last-run.html  (open with /report open)
```

From the REPL:

- `/report`: show the path of the most recent report
- `/report open`: launch the report in the default browser (macOS `open`, Linux `xdg-open`, Windows `start`)

### Lifecycle

By default the report is **overwritten on every turn** at `~/.9rh/last-run.html`. The path is configurable:

- CLI: `--report-path <path>` overrides per-invocation
- CLI: `--no-report` disables reports entirely
- Config: `reportPath` in `~/.9rh/config.json` sets the default

To preserve each turn's report instead of overwriting, set `keepReports: true` in `~/.9rh/config.json`. The reports then go to `~/.9rh/reports/run-<runId>.html`.

### File change tracking

For every `write_file` call, 9rh captures the file's content **before** the call and reads it **after** the call. The report shows a real before/after diff (computed inline using LCS, with no external diff library). File contents larger than ~32KB are truncated for the diff with a marker.

### Token usage

Token counts come from the final `usage` chunk of the streaming response (`stream_options: { include_usage: true }` is set on every chat-completion call). The report shows prompt, completion, and total tokens.
