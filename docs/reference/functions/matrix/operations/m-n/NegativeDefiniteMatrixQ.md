# NegativeDefiniteMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
NegativeDefiniteMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](../g-i/IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../j-l/LowerTriangularMatrixQ.md) · [`NegativeSemidefiniteMatrixQ`](NegativeSemidefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a symmetric or Hermitian matrix has all eigenvalues negative.

## Details

- `NegativeDefiniteMatrixQ(A, tol?)` returns `true` when every eigenvalue of the Hermitian part of `A` is below `-tol`; the default tolerance is `1e-12 · max(1, max|entry|)`.
- A non-square or non-finite input returns `false`.

## Options

- `tol` — absolute comparison tolerance.

## Examples

### Basic Examples

```ts
NegativeDefiniteMatrixQ([
  [-2, 0],
  [0, -3],
]); // => true
NegativeDefiniteMatrixQ([
  [-2, 0],
  [0, 3],
]); // => false
```

## See Also

[`NegativeSemidefiniteMatrixQ`](NegativeSemidefiniteMatrixQ.md) allows zeros, and [`IndefiniteMatrixQ`](../g-i/IndefiniteMatrixQ.md) in this category tests the mixed case.
