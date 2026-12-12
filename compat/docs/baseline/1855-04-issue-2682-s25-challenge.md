# Challenge: #2682 slice 25 (PR #2755, move `cov`/`corrcoef` to `native/stats`)

Refs #2682, Refs #1855

## Audit

- Function bodies moved verbatim (diff of removed vs added lines: only header doc, import paths, and the `Vec`/`mean` helpers relocated).
- `functions` index `cov`/`corrcoef` identity === `native/stats/covariance.ts` exports (bun probe: `true true`).
- Outputs unchanged on probes (2x3 data, NaN input, constant columns -> NaN matrix).
- No forbidden patterns or closing keywords in diff/commits; layer report 12 -> 11, 0 new.
- mathjs 15.3.0 has no `cov`/`corrcoef`; compat surface unaffected (CI Pinned MathJS unit suite + export lock pass).
- CI: 11 pass, 2 skipping.

## Findings

- F1 (nit, pre-existing, not introduced): `functions/src/native/stats/covariance.ts:140` carries `x as Vec`, moved verbatim from composite; not a new added-line cast pattern of the forbidden list but an `as` assertion. Not blocking.
- F2 (nit, pre-existing): covariance matrix not exactly symmetric on diagonal pass (`cov([[1,2],[3,5],[4,4]])` -> `2.333333333333333` vs `2.3333333333333335`); same output on origin/main. No mathjs oracle exists.

## Reviewer resolution

- F1: **Fixed.** `numberVector` takes `ArrayLike<unknown> | VectorMatrix`, so `numberVector('cov', x)` needs no assertion; cast removed.
- F2: **Invalid.** The matrix is symmetric by construction (`out[i][j] = out[j][i] = c`). The two diagonal entries are variances of different columns (`[1,3,4]` and `[2,5,4]`), not mirrored cells; they differ only in the last ulp of rounding. Same output on origin/main; mathjs 15.3.0 has no `cov`, so there is no oracle to diverge from.

No failing test added: no behavioural gap versus mathjs 15.3.0 or versus origin/main was found.
