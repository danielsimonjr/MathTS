# Challenge: #2682 slice 19 (expm moves to the typed barrel)

Refs #2682, Refs #1855

Diff audited: `git diff origin/main...HEAD` (7 files). No forbidden casts, ignores or skips; no
closing keywords; no tolerance, budget or expected-value change (the one test edit changes only an
import path). The baseline loses exactly the removed `factories/index.ts -> typed/matrix-ops.ts` edge.

Probes against pinned mathjs 15.3.0 (compat dist built from this branch), via `create(all)`:
`expm` on Array, DenseMatrix, SparseMatrix (result class kept), `[[-0]]`, `[[NaN]]`, `[[Infinity]]`
(same error text), scalar input (same TypeError text), the parse path `evaluate('expm(...)')`, and
`expm.name`. All identical. `functions.expm === functions.matrixExpm`.

## Findings

None.

## Reviewer pass

No challenger findings to resolve. Maintainer review found one nit, Fixed: the move left an empty
`// matrix` section header in `functions/src/factories/index.ts`; removed. Re-ran `bun run build`,
`functions-layers.mjs` (21), export lock (5712 OK), gen-internal/parity-names `--check`, functions
`tsc --noEmit`, `dogfood-1233-empty-matrix-ops` (37 pass), compat `error-mapping-1799` (89 pass / 0 fail),
`bun run prepush` OK. `tools/test/bundle-budget.json` unchanged vs origin/main.
