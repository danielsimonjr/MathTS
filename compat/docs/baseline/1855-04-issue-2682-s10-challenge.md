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
