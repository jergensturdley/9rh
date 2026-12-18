# QA Audit and Hardening Design

## Intent

Audit the CLI engine and Electron desktop shell, fix reproducible correctness and security defects, and make small improvements that fit the existing architecture. The work is complete when the focused regressions and the standard root and desktop checks pass.

## Approach

Use one evidence-first pass rather than separate broad rewrites. Existing tests and source contracts determine each fix. Alternatives considered were a dependency-only audit, which would miss the confirmed runtime defects, and a large architectural refactor, which would make the changes difficult to verify and review.

## Changes

- Canonicalize indexer test paths on macOS, isolate global index operations by working directory, and align search argument validation with the public tool schema.
- Preserve sandbox stderr, report direct-executor timeouts accurately, and make temporary sandbox profiles unique across parallel calls.
- Restrict packaged Electron navigation to the bundled renderer document, reject IPC from web contents that do not belong to an application window, and resolve replay files through the real filesystem before checking containment.
- Apply non-breaking dependency security updates and review any advisories that remain.
- Preserve current public APIs, renderer contracts, sandbox behavior, and dependency conventions.

## Constraints

TypeScript stays strict with no `as any`. Root imports use `.js` suffixes; desktop imports use bundler resolution. New tests use the existing Jest and Vitest suites. No new runtime dependency is introduced.

## Builder Decisions

The audit scope includes development dependencies because Vite, Vitest, Electron, and packaging tools process untrusted project content. Findings without a demonstrated impact or a clear contract violation are reported rather than changed speculatively.
