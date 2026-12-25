# SymmetricMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
SymmetricMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](../g-i/IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../j-l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../m-n/NegativeDefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether `Aᵀ = A` within a tolerance.

## Details

- `SymmetricMatrixQ(A, tol?)` returns `true` when `A` equals its transpose within the tolerance; the default tolerance is `1e-12 · max(1, max|entry|)`.
- A non-square or non-finite input returns `false`; `NaN` entries make any comparison unequal, so they also return `false`.

## Options

- `tol` — absolute comparison tolerance.

## Examples

### Basic Examples

```ts
SymmetricMatrixQ([
  [1, 2],
  [2, 3],
]); // => true
SymmetricMatrixQ([
  [1, 2],
  [3, 4],
]); // => false
```

## See Also

[`issymmetric`](../g-i/issymmetric.md) is the SciPy spelling, and [`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) conjugates.
