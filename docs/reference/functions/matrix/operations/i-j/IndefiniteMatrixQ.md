# IndefiniteMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
IndefiniteMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../f-h/HermitianMatrixQ.md) · [`LowerTriangularMatrixQ`](../l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../n-o/NegativeDefiniteMatrixQ.md) · [`NegativeSemidefiniteMatrixQ`](../n-o/NegativeSemidefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a real symmetric matrix has both positive and negative eigenvalues.

## Details

- `IndefiniteMatrixQ(A)` returns `true` when `A` is symmetric and its eigenvalues include both a positive and a negative one (semidefinite matrices return `false`).
- The result is `false` for a non-symmetric input, a non-square one, or one holding `NaN`.

## Options

- None.

## Examples

### Basic Examples

```ts
IndefiniteMatrixQ([
  [1, 0],
  [0, -2],
]); // => true
IndefiniteMatrixQ([
  [1, 0],
  [0, 0],
]); // => false
```

## See Also

[`PositiveDefiniteMatrixQ`](../p-1/PositiveDefiniteMatrixQ.md) and [`NegativeDefiniteMatrixQ`](../n-o/NegativeDefiniteMatrixQ.md) test the one-sided alternatives.
