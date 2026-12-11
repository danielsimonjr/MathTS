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
