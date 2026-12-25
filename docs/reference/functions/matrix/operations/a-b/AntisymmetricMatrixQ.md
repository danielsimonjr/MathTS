# AntisymmetricMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
AntisymmetricMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](AntihermitianMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](../g-i/IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../j-l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../m-n/NegativeDefiniteMatrixQ.md) · [`NegativeSemidefiniteMatrixQ`](../m-n/NegativeSemidefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether `Aᵀ = -A` within a tolerance (skew-symmetric test).

## Details

- `AntisymmetricMatrixQ(A, tol?)` returns `true` when `Aᵀ = -A` entrywise: the diagonal entries must be `0`, and `A[i][j] = -A[j][i]` must hold within the tolerance.
- The input must be square and hold only finite entries; a non-square input or one holding `NaN` returns `false`, and a 0 × 0 matrix returns `true`.
- Complex entries conjugate to nothing here: only the real transpose is compared, so a matrix with nonzero imaginary diagonal parts fails the test.
- The default tolerance is `1e-12 · max(1, max|A[i][j]|)`; an explicit `tol` is absolute.

## Options

- `tol` — absolute comparison tolerance for the entrywise test.

## Examples

### Basic Examples

```ts
AntisymmetricMatrixQ([
  [0, 1],
  [-1, 0],
]); // => true
AntisymmetricMatrixQ([
  [0, 1],
  [1, 0],
]); // => false
```

### Scope

```ts
AntisymmetricMatrixQ([
  [new Complex(0, 1), 0],
  [0, new Complex(0, -1)],
]); // => false
```

## See Also

[`SymmetricMatrixQ`](../s-1/SymmetricMatrixQ.md) tests `Aᵀ = A`, and [`AntihermitianMatrixQ`](AntihermitianMatrixQ.md) tests the conjugate form.
