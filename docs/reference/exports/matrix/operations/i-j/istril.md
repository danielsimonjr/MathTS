# istril

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
istril(A: ComplexOrRealMatrixInput, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../f-h/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../n-o/NegativeDefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a matrix is lower triangular within a tolerance.

## Details

- `istril(A, tol?)` returns `true` when every entry above the diagonal has magnitude at most `tol` (default `0`).

## Options

- `tol` — absolute tolerance (default `0`).

## Examples

### Basic Examples

```ts
istril([
  [1, 0],
  [3, 4],
]); // => true
istril([
  [1, 2],
  [3, 4],
]); // => false
```

## See Also

[`LowerTriangularMatrixQ`](../l/LowerTriangularMatrixQ.md) is the Mathematica spelling, and [`istriu`](istriu.md) mirrors it.
