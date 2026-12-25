# SquareMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
SquareMatrixQ(expr: unknown): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](../g-i/IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../j-l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../m-n/NegativeDefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a value is a nonempty square 2-D array or matrix.

## Details

- `SquareMatrixQ(expr)` returns `true` for a nonempty 2-D array whose rows all have the row count as their length — matrices of the package (`DenseMatrix`, `SparseMatrix`, boxed descriptors) included — and `false` otherwise.
- Nested containers inside the rows disqualify the input.

## Options

- None.

## Examples

### Basic Examples

```ts
SquareMatrixQ([
  [1, 2],
  [3, 4],
]); // => true
SquareMatrixQ([[1, 2]]); // => false
```

## See Also

[`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) tests the structure after the shape, and `MatrixQ` in `functions` tests the numeric type.
