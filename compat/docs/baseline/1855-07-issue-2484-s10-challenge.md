# Challenge: #2484 slice 10 (PR #2725) — Refs #2484, Refs #1855

Probe (pinned mathjs 15.3.0): `bignumber(matrix([1,2])).type` = DenseMatrix,
`complex(matrix([1])).type` = DenseMatrix, `bignumber(sparse([[1]])).type` = SparseMatrix.
mathjs declares `bignumber(x: Matrix): Matrix`, `complex(x: Matrix): Matrix`, `bigint(x: Matrix): Matrix`.

Failing pin: `compat/tests/chain-conversions-2484-s10-challenge{.test.ts,-type-consumer.mts}`
(`bunx tsc --ignoreConfig --noEmit --strict --module nodenext --moduleResolution nodenext --skipLibCheck <fixture>`).

- F1 (medium) `compat/src/shims.ts` `bignumber(value: CompatMatrixValue | …): unknown` — Matrix/SparseMatrix input typed `unknown`, not `Matrix` (TS2322 x2).
- F2 (medium) `compat/src/shims.ts` `compatComplexImpl` — `complex(Matrix)` matches no overload (TS2769); the
  fallback result type is `MathjsComplexValue & MathArray<MathjsComplexValue>`, an impossible intersection.
- F3 (low) `functions/src/factories/index.ts` `bigint(Matrix): BridgeMatrix` — not assignable to compat `Matrix` (TS2322).

No forbidden patterns, budget edits or closing keywords in the slice diff. Array overloads match both runtimes.
