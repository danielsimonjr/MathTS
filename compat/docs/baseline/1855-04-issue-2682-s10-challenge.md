# Challenge: #2682 slice 10 (CAS barrel, PR #2713)

Refs #2682, Refs #1855. Branch `gemini/1855-04-issue-2682-s10-cas-barrel`, audited head `812ebae82`.

## Clean

- Diff is git mv + import rewrites + barrel; `index.ts` exports the same names (`symbolicIntegral`, the five real-roots names, `export *` of the old `typed/cas.ts`). Public surface unchanged; compat behaviour untouched (no compat src change), so no mathjs 15.3.0 divergence is reachable from this PR.
- No forbidden casts/ignores/`.skip(`, no closing keywords, no budget/gate/tolerance edits, no expected values changed (test edits are import paths only).

## Findings

- **F1 (medium, checker gap)** `tools/test/functions-layers.mjs:57` — `cas/` is declared a layer in `functions/ARCHITECTURE.md` and `cas/index.ts` but `VIOLATION_CATEGORIES` has no rule for it; only `./cas/index.js` was added to the index allow-list. Nothing stops new imports into `cas/`. Pin: `tools/test/functions-layers-cas.challenge.test.mjs` test F1 (fails).
- **F2 (medium, doc contradicts code)** `functions/src/cas/index.ts:5-6`, `functions/ARCHITECTURE.md` table row `src/cas/` — claims cas sits above typed/factories and "no layer imports" it, but six non-cas modules import `cas/` leaves: `typed/algebra.ts:51,57,69`, `typed/polynomial-ideal.ts:15,21`, `typed/factorization/multi-poly.ts:17`, `typed/polynomial-root-expressions.ts:2`, `algebra/simplify.ts:10`, `algebra/symbolicEqual.ts:2`. `typed/algebra.ts` ↔ `cas/polynomial-canonical.ts` is a direct module cycle (pre-existing, now hidden under a layer claim). Shared leaves (`render-polynomial`, `polynomial-limits`, `polynomial-canonical`, `exact-identity`, `real-roots`) belong in `shared/`/`native/` or the checker needs a typed→cas category with a baseline. Pin: test F2 (fails).
- **F3 (low, plan deviation)** Issue #2682 accepted three declared barrels (`typed/`, `factories/`, `native/`) + `shared/`; this slice adds a fourth (`cas/`) without the issue recording that decision, and the step is not one of plan PRs 4–11 as named. Needs maintainer sign-off on the issue.

Run: `node --test tools/test/functions-layers-cas.challenge.test.mjs` → 2 fail (not wired into CI).

## Resolution (reviewer pass 3)

- **F1 Fixed.** `tools/test/functions-layers.mjs` gains category `layerImportsCas` (any `functions/src/**` module outside `cas/`, except the root `index.ts` barrel re-export, importing `functions/src/cas/**`). New node:test case in `tools/test/functions-layers.test.mjs` (CI-wired, 8/8 pass) pins detection and the root/cas exemptions. A new import into `cas/` now fails the checker.
- **F2 Fixed (doc corrected + edges baselined).** `cas/index.ts` and `functions/ARCHITECTURE.md` (table row + rule 6) now state the rule and list the nine pre-existing leaf edges (all present on `origin/main` before this slice, e.g. `typed/algebra.ts -> cas/polynomial-canonical.ts`), including the `typed/algebra.ts` ↔ `cas/polynomial-canonical.ts` cycle. They are recorded in `docs/Architecture/functions-layers-baseline.json` `layerImportsCas` (9) so they can only shrink; moving the leaves below `typed/` is a later #2682 step (moves and edits stay in separate PRs). The challenger pin file is removed; its F1 assertion is superseded by the CI-wired test, its F2 assertion is the baseline target.
- **F3 Fixed (rationale recorded).** The plan placed CAS in `native/`, but CAS imports `factories/evaluate.ts`, which rule 5 (`nativeImportsFactories`) forbids for `native/`; a separate `cas/` barrel is the only placement that adds no violation. `ARCHITECTURE.md` records the rationale and the PR body asks for maintainer sign-off on #2682.
