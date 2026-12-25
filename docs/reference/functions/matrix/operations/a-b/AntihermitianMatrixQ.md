# AntihermitianMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
AntihermitianMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean
```

**See Also:** [`AntisymmetricMatrixQ`](AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](../g-i/IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../j-l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../m-n/NegativeDefiniteMatrixQ.md) · [`NegativeSemidefiniteMatrixQ`](../m-n/NegativeSemidefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether `A + A† = 0` within a tolerance (skew-Hermitian test).

## Details

- `AntihermitianMatrixQ(A, tol?)` returns `true` when `A` equals minus its conjugate transpose: the diagonal real part must be `0`, and `A[i][j] = -conj(A[j][i])` must hold within the tolerance.
- The input must be square and hold only finite entries; a non-square input or one holding `NaN` returns `false`, and a 0 × 0 matrix returns `true`.
- The default tolerance is `1e-12 · max(1, max|A[i][j]|)` (absolute for entries of magnitude below 1). An explicit `tol` is applied as given.
- A real skew-symmetric matrix is also antihermitian, since real entries conjugate to themselves.

## Options

- `tol` — absolute comparison tolerance for the entrywise test.

## Examples

### Basic Examples

```ts
AntihermitianMatrixQ([
  [new Complex(0, 1), 2],
  [-2, new Complex(0, -2)],
]); // => true
```

```ts
AntihermitianMatrixQ([
  [0, 1],
  [-1, 0],
]); // => true
AntihermitianMatrixQ([
  [1, 2],
  [3, 4],
]); // => false
```

## See Also

[`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) tests `A = A†`, and [`AntisymmetricMatrixQ`](AntisymmetricMatrixQ.md) tests the non-conjugate form.
