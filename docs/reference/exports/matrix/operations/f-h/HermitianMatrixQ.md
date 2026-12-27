# HermitianMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
HermitianMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`IndefiniteMatrixQ`](../i-j/IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../n-o/NegativeDefiniteMatrixQ.md) · [`NegativeSemidefiniteMatrixQ`](../n-o/NegativeSemidefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether `A = A†` within a tolerance.

## Details

- `HermitianMatrixQ(A, tol?)` returns `true` when `A` equals its conjugate transpose: the diagonal imaginary part must be `0`, and `A[i][j] = conj(A[j][i])` must hold within the tolerance.
- The default tolerance is `1e-12 · max(1, max|A[i][j]|)`; the input must be square and finite, and a non-square or `NaN`-holding input returns `false`.

## Options

- `tol` — absolute comparison tolerance.

## Examples

### Basic Examples

```ts
HermitianMatrixQ([
  [2, 2],
  [2, 4],
]); // => true
HermitianMatrixQ([
  [1, 1],
  [0, 1],
]); // => false
```

## See Also

[`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) tests the negated form, and [`ishermitian`](../i-j/ishermitian.md) is the SciPy spelling.
