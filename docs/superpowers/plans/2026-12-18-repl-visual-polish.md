# REPL Visual Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve REPL alignment and dashboard readability without changing the established visual style.

**Architecture:** Make localized changes to the existing pure dashboard renderer and event renderer in `src/tui.ts`. Preserve geometry, colors, borders, and interactions.

**Tech Stack:** TypeScript, Node.js ANSI TUI, Jest.

**Spec:** `docs/superpowers/specs/2026-12-18-repl-visual-polish-design.md`

## Global Constraints

- No new dependencies, colors, widgets, themes, layout modes, or interaction changes.
- Use two spaces for top-level transcript entries and four for continuation details.
- Preserve narrow-terminal behavior and `.js` import suffixes.

## Review Focus

- Long thinking snippets show one ellipsis and continuation lines remain indented.
- Tool output wrapped over several lines aligns under the initial result prefix.
- Dashboard rows retain equal visible widths after adding section labels.

---

### Task 1: Dashboard and transcript polish

**Files:**
- Modify: `src/tui.ts`
- Test: `src/__tests__/tui.test.ts`

**Interfaces:**
- Consumes: existing `renderDashboardLines` and `createTuiRenderer` signatures.
- Produces: unchanged public APIs with refined rendered text.

- [ ] Add failing tests asserting a single `9rh` heading, single thinking-preview ellipsis, `activity` and `tools` labels, two-space tool-call headings, and indented continuation lines for thinking and tool results.
- [ ] Run `npm test -- --runInBand src/__tests__/tui.test.ts` and confirm the new assertions fail for the current rendering.
- [ ] Update only the corresponding dashboard strings and transcript indentation in `src/tui.ts`.
- [ ] Re-run the focused suite and expect all TUI tests to pass.
- [ ] Run `npm run build` and `npm test -- --runInBand`; expect both to pass.
- [ ] Render a representative dashboard and event sequence, inspect the output, and run `git diff --check` plus `git status --short`.
