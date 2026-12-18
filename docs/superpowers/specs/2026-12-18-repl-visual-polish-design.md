# REPL Visual Polish Design

## Intent

Improve REPL readability while preserving the existing visual style, color palette, box drawing, two-column layout, and interaction model.

## Approach

Use a small content-and-alignment pass in `src/tui.ts`. A dashboard restructure would add unnecessary layout risk, and a theme change would violate the request to keep the overall style.

## Changes

- Remove the duplicated `9rh · 9rh` dashboard heading and the double ellipsis in thinking previews.
- Use existing blank dashboard rows for lightweight `activity` and `tools` section labels.
- Indent continuation lines in thinking snapshots and tool output to align with their initial prefixes.
- Align tool-call headings with the rest of the transcript.

## Constraints

No new dependencies, colors, widgets, themes, layout modes, or interaction changes. Keep ANSI width behavior and narrow-terminal fallbacks intact. Add focused Jest coverage and verify the existing TUI and root suites.

## Builder Decision

The exact spacing is two spaces for top-level transcript entries and four spaces for their continuation details, matching the existing receipt and summary indentation.
