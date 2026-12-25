# NormalMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
NormalMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](../g-i/IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../j-l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](NegativeDefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether `A·Aᴴ = Aᴴ·A` within a tolerance.

## Details

- `NormalMatrixQ(A, tol?)` compares the Gram products of the rows and columns of the Hermitian part-aware input; symmetric, Hermitian, and orthogonal matrices are all normal.
- The default tolerance is `1e-12 · max(1, max|entry|²)`; a non-square or non-finite input returns `false`.

## Options

- `tol` — absolute comparison tolerance.

## Examples

### Basic Examples

```ts
NormalMatrixQ([
  [0, 1],
  [-1, 0],
]); // => true
NormalMatrixQ([
  [1, 1],
  [0, 1],
]); // => false
```

## See Also

[`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) and [`OrthogonalMatrixQ`](../o/OrthogonalMatrixQ.md) are the special normal cases.
