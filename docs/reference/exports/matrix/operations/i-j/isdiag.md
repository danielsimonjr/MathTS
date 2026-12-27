# isdiag

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
isdiag(A: ComplexOrRealMatrixInput, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../f-h/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../n-o/NegativeDefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a matrix is diagonal within a tolerance.

## Details

- `isdiag(A, tol?)` returns `true` when every off-diagonal entry has magnitude at most `tol` (default `0`, the exact test).

## Options

- `tol` — absolute tolerance (default `0`).

## Examples

### Basic Examples

```ts
isdiag([
  [3, 0],
  [0, 5],
]); // => true
isdiag([
  [3, 1],
  [0, 5],
]); // => false
```

## See Also

[`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) is the Mathematica spelling, and [`bandwidth`](../a-b/bandwidth.md) measures the exact band.
