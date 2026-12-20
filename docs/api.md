# Programmatic API

## Programmatic API

9rh exposes the core agent, the backends, and the support modules as a library:

```ts
import { Agent, detectBackend, DirectBackend, RouterBackend } from "9rh";

// Auto-detect: returns a RouterBackend if 9router is running, otherwise
// a DirectBackend from env-var hints.
const backend = (await detectBackend()).backend;

const agent = new Agent({
  baseURL: backend.baseURL,
  apiKey: backend.apiKey,
  model: "kr/claude-sonnet-4.5",
  maxIterations: 20,
  continuationPolicy: {
    maxContinuations: 1,
    modelSwitch: { toModel: "continuation-heavy" },
  },
  workDir: process.cwd(),
  onEvent: (event) => {
    if (event.type === "thinking") process.stdout.write(event.text);
    if (event.type === "tool_call") console.log(`-> ${event.name}`, event.args);
  },
});

await agent.run("Create a fibonacci function in src/math.ts");
```

The package exports:

- `Agent`: the ReAct loop and tool execution
- `TOOL_DEFINITIONS`, `executeTool`: the sandboxed tool set and its dispatcher
- `ensureRouter`: start 9router and return its baseURL/apiKey (legacy helper, superseded by `detectBackend`)
- `detectBackend`: auto-detect a `Backend` from env vars, CLI flags, and reachability
- `DirectBackend`, `RouterBackend`: concrete backend implementations
- `Backend`, `BackendName`, `ModelInfo`, `ProviderInfo`, `ComboInfo`, `KeyInfo`, `HealthSnapshot`: backend interface and types
- `parseTaskSpecification`, `synthesizeTestPlan`, `formatSpecDrivenPrompt`, `shouldUseSpecDrivenTesting`: spec-driven testing helpers
- `createRunVisualization`, `applyAgentEvent`, `applyReplayEvent`, `renderRunVisualization`, `exportRunVisualization`, `visibleSteps`: live run visualization
- `Orchestrator`: the multi-role team pipeline, with its config, event, and result types
- `SessionLedger`, `buildTurnDigest`: the per-session ledger and the receipts digest (`LedgerView`, `LedgerTurn`, `TurnDigest`, `DigestFileEntry`, `DigestCommandEntry`, `StoredToolResult`)
- `planRewind`, `applyRewind`: turn-level workdir undo (`RewindPlan`, `RewindAction`, `RewindSkip`, `RewindResult`)
- `listRunLogs`, `readEventLog`, `renderEventLog`, `mapReplayEvent`: flight-recorder listing and paced playback (`RunLogInfo`, `ReplayEvent`, `ReplayRenderOptions`)
- `readUserConfig`, `updateUserConfig`, `resolveConfiguredModel`, `configPath`, `ninerhHome`, `ninerhDir`: `~/.9rh/config.json` and the app home (`UserConfig`, `SandboxBackend`)
- `getCliToken`, `readFirstApiKey`: 9router native-API auth, the `x-9r-cli-token` header and the stored bearer key
- `PROVIDER_PRESETS`, `getProviderPreset`, `listProviderPresetIds`: direct-mode provider presets (`ProviderPreset`)
- `AskUserRequest`, `AskUserResponse`, `ToolApprovalRequest`, `ToolApprovalDecision`, `ToolRiskLevel`, `resolveAskUserCall`: the human-in-the-loop types behind `onAskUser` and `onToolApproval`
- `compressUserInput`, `shouldSuggestTeam`: input compression and the team-suggestion gate
- `discoverSkills`: skill discovery over the user and workdir skill roots (`SkillManifestEntry`, `SkillSource`)
- `getSandboxStatus`: whether OS-level command sandboxing is available (`SandboxStatus`)
- `applyTeamEvent`: the TUI's pure TEAM-lane reducer (`TeamLane`, `TeamLaneEvent`)

The desktop app in `desktop/` is the reference embedder for these exports; see [Desktop app](desktop.md).

## Spec-driven testing mode

For implementation-like tasks, 9rh wraps the raw request with a generated specification and test-plan artifact before the agent loop begins. The artifact preserves the original wording, extracts functional behavior, edge cases, constraints, non-goals, explicit bug reports, and ambiguities, then maps those statements to reviewable unit, integration, edge-case, failure-path, or regression test targets.

The harness emits a `spec_plan` event before major code changes. That event is shown in the TUI and written to replay logs when replay is enabled, so reviewers can inspect which assumptions, coverage entries, gaps, and baseline-failure expectations guided the implementation. Set `specDrivenTesting: false` in `AgentConfig` to opt out.

## Live run visualization

The terminal renderer maintains a live run map during each agent run. It projects streamed `AgentEvent` and `ReplayEvent` data into a timeline and a dependency graph. Every step carries a stage (planning, execution, review, repair, completion) and a status (running, failed, repaired, blocked, done). Tool calls link to their outputs and file paths when available, and checkpoints, circuit-breaker events, repair attempts, and sandbox health render alongside the current step.

Embedders can build exportable audit or handoff views with `createRunVisualization()`, `applyAgentEvent()`, `applyReplayEvent()`, `visibleSteps()`, `renderRunVisualization()`, and `exportRunVisualization()`. These helpers support filtering by stage, status, severity, tool, file, branch, and collapsed-noise views.

The REPL splash is a bounded ASCII plasma animation that finishes in under a second, collapses into a compact `9RH ▸` mark, then clears itself before the prompt appears. The style nods to classic ASCII plasma effects (Joacim Wejdin/Injosoft among them); the code and character art are written for this repo. It runs only in an interactive color terminal (TTY, no CI) at least 72 columns wide, and is skipped in CI, piped output, `--no-color`/`NO_COLOR` environments, and narrow terminals.
