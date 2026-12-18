# QA Audit and Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix confirmed CLI and desktop defects, harden filesystem and Electron trust boundaries, and verify the complete deliverable.

**Architecture:** Keep each fix in its owning module and use the existing test seams. Extract only pure navigation logic needed for DOM-free desktop tests; do not change the public engine or IPC shapes.

**Tech Stack:** Node.js, strict TypeScript, Jest, Electron, React, Vitest, npm lockfiles.

**Spec:** `docs/superpowers/specs/2026-12-18-qa-audit-hardening-design.md`

## Global Constraints

- Root TypeScript imports retain `.js` suffixes; desktop imports do not add them.
- No `as any`, new runtime dependencies, component-rendering tests, or sandbox bypasses.
- Run focused tests before and after each fix, then the standard root and desktop checks.

## Review Focus

- Symlinked `/var` temporary directories must not make valid repositories appear outside the requested root; covered by indexer tests.
- Patterns beginning with `-` must remain grep patterns rather than options; covered by `search_files` tests.
- A timeout killed by `SIGTERM` must set `timedOut`; covered by direct-executor tests.
- A dropped local HTML file must not inherit the Electron preload bridge; covered by navigation policy tests.
- A symlink under the replay directory must not grant access to an external JSONL file; covered by replay-service tests.

---

### Task 1: Indexer correctness

**Files:**
- Modify: `src/indexer.ts`
- Test: `src/__tests__/indexer.test.ts`

**Interfaces:**
- Consumes: existing `ensureRepoIndex(workDir)`, `getRepoIndexStatus(workDir)`, and `forceReindex(workDir)` signatures.
- Produces: one `RepoIndexer` per canonical resolved working-directory key.

- [ ] Add a failing test that performs global index operations in two temporary repositories and expects each status to describe its own directory.
- [ ] Run `npm test -- --runInBand src/__tests__/indexer.test.ts` and confirm the new case fails while canonical-path assertions also fail on macOS.
- [ ] Replace the single global indexer with a resolved-workdir map and canonicalize the test fixture root with `realpathSync` before relative-path assertions.
- [ ] Re-run the focused suite and expect all indexer tests to pass.

### Task 2: Tool search behavior

**Files:**
- Modify: `src/tools.ts`
- Test: `src/__tests__/toolsWebFs.test.ts`

**Interfaces:**
- Consumes: `search_files` schema fields `pattern`, `path`, `glob`, and `case_insensitive`.
- Produces: validation for the same fields that execution reads.

- [ ] Add failing cases for a pattern beginning with `-`, `glob` filtering, and invalid `case_insensitive` input.
- [ ] Run the focused Jest file and confirm the new cases fail.
- [ ] Validate `glob` and `case_insensitive`, pass the pattern with `grep -e`, and add `--` before the search path.
- [ ] Re-run the focused suite and expect all cases to pass.

### Task 3: Executor diagnostics and profile isolation

**Files:**
- Modify: `src/sandbox/executor.ts`, `src/sandbox/sandboxer.ts`
- Test: `src/sandbox/__tests__/sandbox.test.ts`

**Interfaces:**
- Consumes: existing `ExecutionResult` fields and `SandboxProvider.exec`.
- Produces: unchanged result shape with accurate output and timeout fields.

- [ ] Add failing tests proving direct timeouts set `timedOut` and sandbox stderr is included with stdout.
- [ ] Run the sandbox Jest suite and confirm both failures.
- [ ] Detect the direct executor's killed-by-timeout result, combine sandbox stdout/stderr using the existing direct/container format, and use a unique random identifier for each sandbox profile.
- [ ] Re-run the suite, including concurrent sandbox calls, and expect it to pass.

### Task 4: Electron navigation and IPC hardening

**Files:**
- Create: `desktop/src/main/navigation.ts`
- Modify: `desktop/src/main/index.ts`, `desktop/src/main/ipc.ts`
- Test: `desktop/src/main/navigation.test.ts`, `desktop/src/main/ipc.test.ts`

**Interfaces:**
- Consumes: the renderer file URL, optional development-server URL, and Electron `IpcMainInvokeEvent`.
- Produces: `isRendererNavigationAllowed(url, rendererUrl, devServerUrl?): boolean`; IPC succeeds only for an application window's own web contents.

- [ ] Add failing pure tests for the exact packaged renderer, another local HTML file, and the development origin; add an IPC test with a foreign sender.
- [ ] Run the focused Vitest files and confirm the new expectations fail.
- [ ] Pin production navigation to the exact renderer URL and verify `BrowserWindow.fromWebContents(event.sender)` owns the sender before invoking a handler.
- [ ] Re-run the focused tests and expect them to pass.

### Task 5: Replay containment and state cleanup

**Files:**
- Modify: `desktop/src/main/replayService.ts`
- Test: `desktop/src/main/replayService.test.ts`

**Interfaces:**
- Consumes: existing `ReplayService.start(input)` contract.
- Produces: realpath-confined playback and no active replay left behind when log reading fails.

- [ ] Add failing tests for a symlink escaping `logDir` and a failed read followed by a successful start.
- [ ] Run the focused Vitest file and confirm the new cases fail.
- [ ] Resolve both log directory and candidate through `realpath`, validate extension and containment after resolution, and clear pending state on read failure.
- [ ] Re-run the focused suite and expect it to pass.

### Task 6: Dependencies and full verification

**Files:**
- Modify if npm resolves updates within declared ranges: `package-lock.json`, `desktop/package-lock.json`

**Interfaces:**
- Consumes: existing package manifests and lockfiles.
- Produces: patched non-breaking dependency resolutions.

- [ ] Run `npm audit fix` in root and desktop, then inspect `npm audit` output for remaining advisories.
- [ ] Run root `npm run build` and `npm test -- --runInBand`; expect the build and all suites to pass.
- [ ] Run desktop `npm run typecheck`, `npm test -- --run`, and `npm run build`; expect all to pass.
- [ ] Run the documented desktop `NINERH_SMOKE=1` bridge check and expect `SMOKE OK`.
- [ ] Review `git diff --check`, `git status --short`, and the final diff for unintended files or stale comments.
