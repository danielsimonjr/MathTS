# Challenge Report: Item 04 (#2682) — Slice 1 (PR #2694)

Audited commit `2ee961c91` on branch `gemini/1855-04-issue-2682-s1-layers-guardrails` against issue #2682, `functions/ARCHITECTURE.md`, and the #1855 hard rules.

## Hard Rules Check

- Issue references: `Refs #2682, Refs #1855` only (no forbidden closing keywords).
- Budgets/gates: `tools/test/bundle-budget.json` and `tools/test/wall-clock-gates.json` untouched.
- Forbidden patterns: none found in added `.mjs` files.
- Changelog fragment: present (`changelog-fragments/2026-12-09-functions-layers-guardrails.md`).

## Findings

### F1 (Medium) — Missing `check:functions-layers` script in root `package.json`
- **Location:** `tools/test/functions-layers.mjs:231`, `docs/Architecture/functions-layers-baseline.json:3`, `package.json`
- **Evidence:** Both `tools/test/functions-layers.mjs` (baseline note generator) and `docs/Architecture/functions-layers-baseline.json` instruct developers to run `` `bun run check:functions-layers` ``, but root `package.json` does not define `check:functions-layers` (or `check:functions-layers:test`). The PR 1 task spec permits wiring via `package.json` scripts (while leaving `.github/workflows/ci.yml` to maintainers).

### F2 (Medium) — Overly permissive `./typed/unit.js` allowlist in `analyzeFunctionsLayers`
- **Location:** `tools/test/functions-layers.mjs:37-44`, `tools/test/functions-layers.mjs:115-120`
- **Evidence:** `functions/ARCHITECTURE.md` specifies that `src/index.ts` may only re-export the explicit tie-breaks `to` and `toBest` from `./typed/unit.js`. However, `ALLOWED_INDEX_REEXPORT_TARGETS` whitelists the entire `./typed/unit.js` specifier without checking `dep.imports`, so `export * from './typed/unit.js'` or `export { createUnit } from './typed/unit.js'` passes with 0 violations.
- **Failing test:** `tools/test/functions-layers.test.mjs` — `flags non-tie-break re-exports from ./typed/unit.js (F2)`.

### F3 (Low) — Silent pass when `functions/src/index.ts` is absent from the dependency graph
- **Location:** `tools/test/functions-layers.mjs:114-125`
- **Evidence:** If `functions/src/index.ts` is missing from `dependency-graph.json` (e.g., due to a malformed or filtered graph), `if (indexInfo)` silently skips `directIndexExports` checking and reports 0 violations instead of failing loudly.
- **Failing test:** `tools/test/functions-layers.test.mjs` — `throws when functions/src/index.ts is missing from the dependency graph (F3)`.
