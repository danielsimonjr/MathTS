# 1855 item 04 (#2682) slice 12 — challenge of PR #2717

Refs #2682, Refs #1855. Branch `gemini/1855-04-issue-2682-s12-drop-matrix-reexports`, head f8b896dda.

## Checks run

- Diff audit (`git diff origin/main...HEAD`): no forbidden casts/ignores/`.skip(`, no closing keywords in commits or PR body; changeset (minor, marks the break) and changelog fragment present; no compat file changed; no tolerance/budget/gate edit.
- Remaining in-repo importers of the ten names all import from `@danielsimonjr/mathts-matrix` (rg over src, tests, examples, docs code).
- `@danielsimonjr/mathts-linalg` dist exports all ten names (probe: missing = []).
- Expression scope: `evaluate('svd') === matrix.svd` and `evaluate('orth') === orth` (identity kept). `qrPivoted`/`lq`/`rq`/`ql`/`condest`/`eigvals`/`powerIteration`/`matrixPinv`/`lstsq` were never in the scope (scope is built from `typed/expression-eval-barrel.ts`, unchanged), so no expression regression.
- Edited tests only move imports to the owner package; no expected value changed.
- CI on #2717: 10 pass, 2 skipped (incl. Pinned MathJS unit suite, Compile & Lint, Benchmark baseline).

## Findings

- F1 (nit, functions/tests/decomposition-expressions-1873.test.ts:13): the scope check compares results with `toEqual`, not binding identity; the identity holds by probe. **Fixed** (reviewer pass): added `expect(m.evaluate('svd')).toBe(svd)` to that test; `bunx vitest run tests/decomposition-expressions-1873.test.ts` 8/8 pass.

No behavioural gap found; compat surface unchanged.
