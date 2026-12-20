# Agent tools and sandbox

## Built-in agent tools

The agent can call sandboxed tools within the selected working directory:

| Tool | Description |
|------|-------------|
| `read_file` | Read file contents, optionally by line range |
| `write_file` | Write or create a file inside the work directory |
| `run_bash` | Run a shell command in the work directory |
| `list_files` | List files and directories |
| `search_files` | Search files with grep |
| `codegraph_search` | Search CodeGraph's local semantic index for symbols |
| `codegraph_context` | Build task-focused repository context from CodeGraph |
| `codegraph_files` | Show indexed file structure from CodeGraph |
| `codegraph_affected` | Find tests affected by changed source files |
| `codegraph_status` | Show CodeGraph index health and statistics |

Paths are sandboxed to the active work directory and cannot escape it. File tools also refuse to read or write through symlinks.

When a project has `.codegraph/`, 9rh's default prompt tells the agent to prefer CodeGraph tools for discovery before broad `list_files`, `search_files`, or `read_file` exploration. CodeGraph must be installed on `PATH`; initialize a project with `codegraph init -i` and refresh stale indexes with `codegraph sync .`.

### Sandbox limitations

The default tool path checks are cross-platform, but OS-level process sandboxing is currently only enabled when macOS `sandbox-exec` is available. Use `/sandbox` in the REPL to see whether shell commands are using `macos-sandbox` or direct fallback. On Linux and other platforms, `run_bash` falls back to direct execution unless you provide a custom `SandboxProvider` through the programmatic API. Treat shell commands as trusted on those platforms and use container-level isolation if you need hard process boundaries.

## Sandbox system

9rh runs tool calls through an isolation layer that restricts filesystem access, network access, and process privileges. `run_bash` is the main consumer.

### Architecture

| Component | File | Responsibility |
|-----------|------|----------------|
| **Sandbox** | `src/sandbox/sandboxer.ts` | Core sandbox class that validates workspace paths and executes through macOS `sandbox-exec` when available |
| **Executor** | `src/sandbox/executor.ts` | `SandboxExecutor` (uses sandbox) vs `DirectExecutor` (no sandbox); both implement the `SandboxProvider` interface |
| **Index** | `src/sandbox/index.ts` | Re-exports what callers actually use: executors, `createExecutor()`, status helpers, and the `SandboxProvider`/`ExecutionResult` types |
| **Observability** | `src/sandbox/executor.ts` | `ObservabilityCollector` records every execution (stdout, stderr, exitCode, timedOut, durationMs, sandboxUsed) and exposes a summary |

### How it works

On macOS, the `Sandbox` class uses `sandbox-exec` when it is installed. On Linux and other platforms, no built-in OS-level sandbox is currently available, so `createExecutor(workDir, { useSandbox: true })` returns `DirectExecutor` instead. Direct `Sandbox.exec()` calls fail closed with a clear "sandbox execution is unavailable" error when the platform sandbox is missing.

The built-in isolation guarantees are path-level checks around the selected `workDir`, symlink blocking for file reads/writes, command timeouts, and output limits. If you need hard Linux process isolation, run 9rh inside a container or provide a custom `SandboxProvider`.

### Sandbox provisioning

Each agent run creates a `Sandbox` instance configured with:
- `workDir`: the project workspace (read/write allowed here only)
- `allowedPaths`: extra directories to permit access to
- `deniedPaths`: always-blocked paths (home dirs, SSH, etc.)
- `networkEnabled`: default false; enable only when needed
- `maxMemoryMB`: memory cap (default 512 MB)
- `maxCPUMs`: CPU time cap (default 30s)
- `timeoutMs`: per-command timeout (default 60s)

When macOS `sandbox-exec` is available, the sandbox profile is generated as a string and passed to `sandbox-exec` on each command invocation.

### Observability

The `ObservabilityCollector` tracks every tool execution and emits a `sandbox_health` event on each agent iteration:

```ts
{ type: "sandbox_health", total, sandboxed, direct, timedOut }
```

This lets operators see:
- How many commands ran in sandboxed vs direct mode
- Which commands timed out
- Whether the sandbox is active and healthy

### Configuration

```ts
import { createExecutor } from "./sandbox/index.js";

// Use sandbox when available, otherwise fall back to direct execution
const executor = createExecutor(workDir, { useSandbox: true });

// Bypass sandbox for trusted environments
const executor = createExecutor(workDir, { useSandbox: false });
```

The agent automatically uses sandboxed execution when available. If `sandbox-exec` is not present on the host, it falls back to `DirectExecutor`.

### Path isolation

All file-based tools (`read_file`, `write_file`, `list_files`, `search_files`) use `sandboxPath()` to resolve and validate that paths stay within `workDir`. Symlinks are explicitly blocked for write operations. `read_file` also blocks reading through symlinks to prevent exfiltration via crafted symlinks inside the workspace.
