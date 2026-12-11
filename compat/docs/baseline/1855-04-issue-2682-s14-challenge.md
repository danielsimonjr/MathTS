# Challenge: item 04 (#2682) slice 14 — root index re-exports only barrels

Refs #2682, Refs #1855. Challenger pass on PR #2721 (`gemini/1855-04-issue-2682-s14-index-barrels`).

## Scope checked

- Hard rules on `git diff origin/main...HEAD`: no forbidden casts/ignores/`.skip(`, no closing keywords, no tolerance or budget change, no expected value changed. Clean.
- Public surface: the diff only moves explicit re-exports from `functions/src/index.ts` into `native/index.ts` and `support/index.ts`. A name in two `export *` barrels would raise TS2308 or drop out of the export lock; the coder reports typecheck passing and 5712 lock names matching. No compat behaviour changes, so mathjs probes were not needed.

## Findings

### F1 (important): the `directIndexExports` violations moved into `native/index.ts`, which hides `native -> factories` edges

- `functions/src/native/index.ts` (the block the PR added) now re-exports 11 modules outside `functions/src/native/`: `descriptive-stats`, `linalg-extra`, `linalg-extra2`, `linalg-special-matrices`, `linalg-svd-extra`, `optimization-extra`, `clustering-extra`, `signal-filter-extra`, `signal/fft-helpers`, `statistics/nan-reductions`, `numeric/propagate-uncertainty`.
- Nine of those import `functions/src/factories/index.ts`, and `propagate-uncertainty` also imports `factories/evaluate.ts` (the expression evaluator). The old `src/index.ts` comment said this module was kept off the typed barrel for exactly that reason. So the native barrel now depends on the factory layer and the evaluator. That breaks ARCHITECTURE.md rule 5 (`nativeImportsFactories`) and the "no other layer imports the evaluator" reasoning.
- `tools/test/functions-layers.mjs` reports none of this, because rule 5 only checks files physically under `functions/src/native/`, and rule 1 only checks `src/index.ts`. The baseline went from 13 to 0 because the problem was hidden, not fixed. If this merges, PR 14's "enforce mode with an empty baseline" would pass while the layering is still violated.
- Pinning test (fails on the PR head): `tools/test/functions-native-barrel-2682-challenge.test.mjs`
  - test 1: `native/index.ts` re-exports only modules under `native/`. It fails and lists the 11 modules.
  - test 2: no module that `native/index.ts` re-exports imports `factories/`. It fails and lists the 9 edges.
- Fix direction (not applied): `git mv` each module under `native/` (or `cas/` for `propagate-uncertainty`, which needs the evaluator), then inject the factory-built helpers (`inv`, `eigs`, `qr`, `median`, `quantileSeq`, `fft`/`ifft`/`complex`) the way `setScalarSimplifier` already does. Alternatively, keep them in a declared non-native barrel. Also extend `functions-layers.mjs` so a barrel's re-export targets count as members of that layer.

### F2 (nit): `support/` now re-exports `factories/evaluate`

- `functions/src/support/index.ts` (end of file) re-exports `evaluate`/`parse`/`compile`/... from `../factories/evaluate.js`. No rule covers `support -> factories`, but the ARCHITECTURE table says the factory surface left `.`. The evaluator is a mathematical entry point rather than support. Record this as a decision in ARCHITECTURE.md, or give it its own barrel.
