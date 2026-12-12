# Challenge: #2682 slice 23 (PR #2749, optimizers into native/numeric)

Refs #2682, Refs #1855.

Audit: `git diff origin/main...HEAD` — no forbidden casts/ignores/skips, no closing keywords,
no changed expected values, budgets untouched. CI: 11 pass, 2 skipping (oracle, bun.lock), 0 fail.

`levenbergMarquardt`/`nelderMead`/`gradientDescent` are not mathjs 15.3.0 functions and compat
does not expose them (`rg` in compat/src: no hits), so no mathjs-observable gap; no failing
oracle test added.

Probe (old `inv`-based delta vs new `solvePivoted`, src via bun):

| A                                           | old (inv)                                                     | new (solvePivoted)           |
| ------------------------------------------- | ------------------------------------------------------------- | ---------------------------- |
| NaN entry                                   | [NaN,NaN]                                                     | [NaN,NaN]                    |
| `[[Inf,1],[1,2]]`                           | [0,NaN]                                                       | [0,-0.5]                     |
| 1e-300 diag, near-singular, empty, `[[-0]]` | identical (singular both throw, both caught by the `/singular | determinant is zero/` retry) |

- F1 (low, functions/src/native/numeric/optimization-extra.ts:241): an infinite entry of JᵀJ now
  yields a finite step instead of NaN. Not mathjs-visible; arguably better. Behaviour change is
  undocumented in the changelog fragment.
- F2 (nit, functions/src/native/numeric/solve-pivoted.ts:40): the shared helper's NumericError
  says `fn: 'linsolve'` also when LM calls it. Swallowed by LM's retry, so not user-visible.

## Reviewer resolution

- F1: Fixed — the Inf behaviour change is now stated in the changelog fragment.
- F2: Fixed — `solvePivoted` takes the caller name (`fn`, default `linsolve`); LM passes
  `levenbergMarquardt`, so its NumericError names the right function.
