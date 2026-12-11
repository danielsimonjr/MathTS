# #2682 slice 11 (scalar search → native/) — challenge

Refs #2682, Refs #1855. PR #2715, head 49e541d5a.

## Audit

- Diff is git mv + import rewrites + barrel re-exports; no forbidden casts/ignores/skips, no closing keywords.
- Export lock: OK (5731 names). Dist probe: gradient, hessian, numericJacobian, logsumexp, cumtrapz, searchScalars, fitScalarParameters, derivativeAt, simplifyScalar, paretoFront all exported as functions.
- Worker entry (`scalar-batch.worker`) still built as a dist sibling of `scalar-batch-parallel.js`; `functions/tests/scalar-batch-parallel.test.ts` + `scalar-search-parallel.test.ts` 39/39 pass.
- Moved typed modules (`sample-reductions`, `sample-gradient`, `numeric-derivatives`) use `mathTyped`, so placing them in `typed/` matches ARCHITECTURE rule 1.
- compat `tests/error-mapping-1799.test.ts` 89 pass / 0 fail. No mathjs-observable behaviour changes, so no failing oracle test written.

## Findings

- F1 (low, process) `docs/Architecture/functions-layers-baseline.json`: `nativeImportsFactories` grows 0 → 1
  (`native/scalar/scalar-search.ts:44` imports `../../factories/index.js` for `simplifyScalar`).
  The baseline is meant to only shrink; documented in `functions/ARCHITECTURE.md` rule 5 as a later injection step.
  Must be emptied before PR 14 enforce mode.

## Resolution (reviewer pass)

- F1: **Fixed.** New import-free module `functions/src/native/scalar/scalar-simplifier.ts` holds the simplifier slot
  (`setScalarSimplifier` / `simplifyScalarAlgebraic`); `factories/index.ts` registers `simplifyScalar` right after
  building the bridge, and `scalar-search.ts` no longer imports `factories/`. The slot lives in its own module because a
  `let` inside `scalar-search.ts` hit a TDZ `ReferenceError` through the import cycle (seen in
  `scalar-search-parallel.test.ts`). The two fallback tests now inject the throwing simplifier through the slot instead of
  spying on the factories namespace (expected values unchanged). `nativeImportsFactories` baseline: 1 → 0;
  `node tools/test/functions-layers.mjs` passes; functions-layers node:test 8/8; scalar-search, scalar-search-parallel,
  scalar-batch-parallel vitest 179/179; compat error-mapping-1799 89/0; export lock OK (5731); gen-internal/parity-names
  --check OK; functions + compat typecheck OK; `bun run prepush` OK; bundle budget unchanged.
