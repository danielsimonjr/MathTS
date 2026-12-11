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

## Resolution (reviewer pass)

- F1 Fixed: `bignumber(CompatMatrixValue)` overload returns `CollectionMatrix<CompatBigNumberInstance>`; the Unit input keeps its own overload.
- F2 Fixed: `compatComplexImpl(CompatMatrixValue)` overload returns `CollectionMatrix<MathjsComplexValue>`. The intersection was only tsc's
  no-overload fallback display, not a declared type; it disappears with the overload.
- F3 Fixed: `functions` `bigint(Matrix)` returns `BigintMatrix` (a `BridgeMatrix` with `toArray`/`valueOf`/`clone` typed over bigints).

Evidence: the challenge fixture compiles with 0 diagnostics (strict NodeNext); runtime `.type` of compat
`bignumber(matrix)`, `bignumber(sparse)`, `complex(matrix)`, `bigint(matrix)` = DenseMatrix, SparseMatrix, DenseMatrix, DenseMatrix.
Strict NodeNext testTypes fixture: 100 compat diagnostics (pinned mathjs: 8), unchanged by this slice's matrix overloads.
