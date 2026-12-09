# Challenge Report: Item 04 (#2682) — Slice 1 (PR #2694)

Audited commit `2ee961c91` on branch `gemini/1855-04-issue-2682-s1-layers-guardrails` against issue #2682, `functions/ARCHITECTURE.md`, and the #1855 hard rules.

## Hard Rules Check

- Issue references: `Refs #2682, Refs #1855` only (no forbidden closing keywords).
- Budgets/gates: `tools/test/bundle-budget.json` and `tools/test/wall-clock-gates.json` untouched.
- Forbidden patterns: none found in added `.mjs` files.
- Changelog fragment: present (`changelog-fragments/2026-12-09-functions-layers-guardrails.md`).

## Findings

### F1 (Medium) — Missing `check:functions-layers` script in root `package.json` — **Fixed**

- **Location:** `tools/test/functions-layers.mjs:231`, `docs/Architecture/functions-layers-baseline.json:3`, `package.json`
- **Evidence:** Both `tools/test/functions-layers.mjs` (baseline note generator) and `docs/Architecture/functions-layers-baseline.json` instructed developers to run `` `bun run check:functions-layers` ``, which does not exist in root `package.json`.
- **Resolution:** Updated `tools/test/functions-layers.mjs` and `docs/Architecture/functions-layers-baseline.json` to reference the runnable command `` `node tools/test/functions-layers.mjs` `` directly (root `package.json` is protected by policy in this environment; adding a `check:functions-layers` alias and wiring into `.github/workflows/ci.yml` remain maintainer follow-ups).

### F2 (Medium) — Overly permissive `./typed/unit.js` allowlist in `analyzeFunctionsLayers` — **Fixed**

- **Location:** `tools/test/functions-layers.mjs:37-44`, `tools/test/functions-layers.mjs:115-120`
- **Evidence:** `functions/ARCHITECTURE.md` specifies that `src/index.ts` may only re-export the explicit tie-breaks `to` and `toBest` from `./typed/unit.js`. Previously, `ALLOWED_INDEX_REEXPORT_TARGETS` whitelisted the entire `./typed/unit.js` specifier without checking `dep.imports`.
- **Resolution:** Removed `./typed/unit.js` from `ALLOWED_INDEX_REEXPORT_TARGETS`, added `ALLOWED_INDEX_TIE_BREAKS` mapping `./typed/unit.js` to `Set(['to', 'toBest'])`, and validated `dep.imports` so any other export from `./typed/unit.js` is flagged. Verified: `node --test tools/test/functions-layers.test.mjs` — `flags non-tie-break re-exports from ./typed/unit.js (F2)` passes (7/7 pass).

### F3 (Low) — Silent pass when `functions/src/index.ts` is absent from the dependency graph — **Fixed**

- **Location:** `tools/test/functions-layers.mjs:114-125`
- **Evidence:** If `functions/src/index.ts` was missing from `dependency-graph.json`, `if (indexInfo)` silently skipped `directIndexExports` checking and reported 0 violations.
- **Resolution:** `analyzeFunctionsLayers` now throws an explicit `Error` when `functions/src/index.ts` is absent from the graph, and synthetic test fixtures in `tools/test/functions-layers.test.mjs` were updated to include `functions/src/index.ts`. Verified: `node --test tools/test/functions-layers.test.mjs` — `throws when functions/src/index.ts is missing from the dependency graph (F3)` passes (7/7 pass).
