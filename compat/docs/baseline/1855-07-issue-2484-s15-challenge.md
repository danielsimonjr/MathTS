# Challenge: #2484 slice 15 (divide / dotDivide / dotMultiply / dotPow declarations)

Refs #2484, Refs #1855. Branch `gemini/1855-07-issue-2484-s15-strict-fixture`, PR #2743, head 86fd62f1c.

Audit: no forbidden pattern in added lines, no closing keyword in title/body/commits, no `tools/` (budget/gate) change, no changed expected value.

Runtime probe (pinned mathjs 15.3.0 vs compat dist, 15 cases incl. Unit/Unit, Unit/cm, SparseMatrix, Matrix/Unit, dotPow of negative base in arrays, dotPow(number, Unit) error): identical.

## Findings

- F1 (medium, `compat/src/compat-arithmetic-types.ts` `ElementwiseCollections`): `dotMultiply(SparseMatrix, 2)` is `unknown`; mathjs types it as the operand (`Matrix`), both runtimes return a SparseMatrix.
- F2 (medium, same type): `dotDivide(Matrix, Unit)` is `unknown`; mathjs types `Matrix`, both runtimes return a DenseMatrix of Units.
- F3 (medium, `CompatDotPow`): `dotPow(Complex, 2)` is `unknown`; mathjs types `Complex`, both runtimes return Complex.

Failing test: `compat/tests/divide-elementwise-2484-s15-challenge.test.ts` (+ `-type-consumer.mts`): runtime kinds pass, tsc check fails with 3 TS2322 (lines 8-10).

Not findings: `dotDivide(Unit, Unit)` (mathjs declares `Unit`, runtime gives number; compat `unknown` does not claim the wrong type).

## Resolution (reviewer pass)

- F1 Fixed: `ElementwiseCollections` gains `BridgeMatrix` operand overloads (what `sparse` returns) giving `CollectionMatrix`.
- F2 Fixed: `ElementwiseProductQuotient` gains `(CollectionMatrix<number>, UnitInstance): CollectionMatrix` (default element type `MathGeneric`, which includes Unit).
- F3 Fixed: `CompatDotPow` gains `(MathjsComplexValue, number | MathjsComplexValue): MathjsComplexValue`.

Evidence: `bun test compat/tests/divide-elementwise-2484-s15-challenge.test.ts compat/tests/divide-elementwise-2484-s15.test.ts`: 5 pass, 0 fail.
