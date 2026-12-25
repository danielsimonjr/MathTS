# NegativeSemidefiniteMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
NegativeSemidefiniteMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](../g-i/IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../j-l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](NegativeDefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a symmetric or Hermitian matrix has no positive eigenvalues.

## Details

- `NegativeSemidefiniteMatrixQ(A, tol?)` returns `true` when every eigenvalue of the Hermitian part of `A` is at most `tol`; the default tolerance is `1e-12 · max(1, max|entry|)`.
- A non-square or non-finite input returns `false`.

## Options

- `tol` — absolute comparison tolerance.

## Examples

### Basic Examples

```ts
NegativeSemidefiniteMatrixQ([
  [-2, 0],
  [0, 0],
]); // => true
NegativeSemidefiniteMatrixQ([
  [-2, 0],
  [0, 3],
]); // => false
```

## See Also

[`NegativeDefiniteMatrixQ`](NegativeDefiniteMatrixQ.md) is the strict variant, and [`IndefiniteMatrixQ`](../g-i/IndefiniteMatrixQ.md) in this category tests the mixed case.
