# #2682 slice 15 (PR 13, lazy expression scope) — challenge

Refs #2682, Refs #1855. Branch `gemini/1855-04-issue-2682-s15-lazy-scope`, PR 2726.

## Probes (compat dist vs pinned mathjs 15.3.0, all equal)

- `create(all).evaluate` of `pi`, `e`, `phi`, `tau`, `i`, `speedOfLight`, `[1,2]`, `matrix([1,2])`,
  `lusolve([[2]],[4])`, `sum([1,2],1)`, `max([[1,2]],1)`, `f(x)=x^2; f(3)`, `evaluate("1+1")`, `typeOf(1)`.
- BigNumber precision 40 before first evaluate: `pi`, `e`, `phi`, `tau`, `LN2`, `1/3`, `i^2`, `speedOfLight`.
- `config({matrix:'Array'})` then `[1,2]` -> Array in both; `import({zz:5})` then `zz+pi`; default
  `evaluate('pi')`; `compile('sqrt(-4)')` -> `2i`; `parser()` function definitions.
- Native `functions`: `config({number:'BigNumber'})` before the first `evaluate('pi')` gives the
  live BigNumber pi (lazy init reads the live config).
- No module outside `factories/index.ts` (which evaluate.ts imports first) writes `factoryScope`,
  so building the snapshot on first use instead of at load sees the same layers.
- Added lines: no forbidden casts/ignores/skips; no closing keywords.

## Findings

- F1 (low, scope): `functions/src/factories/evaluate.ts:332` — the transform overlay and
  `bindNumericConstants(factoryScope.mathWithTransform)` still run at module load; `scopeLayers`
  is not built from the declared barrels. PR 13 is partial (already stated by the coder).
- F2 (nit): `functions/src/factories/evaluate.ts:700` — `compileExpr` calls `expressionScopes()`
  twice per expression; destructure once.
- F3 (low, test coverage): no test pins the laziness itself (that importing the module does not
  build the namespaces); a regression to eager init would pass every test. The bundle-budget
  `treeShake: true` for `subpath-evaluate.js` is the only indirect guard.

No behavioural gap against mathjs 15.3.0 found, so no failing test was added.
