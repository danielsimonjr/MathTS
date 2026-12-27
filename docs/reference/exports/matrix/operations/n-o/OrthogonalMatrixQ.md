# OrthogonalMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
OrthogonalMatrixQ(A: ComplexOrRealMatrixInput, tolOrOptions?: number | OrthogonalityOptions): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../f-h/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](../i-j/IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](NegativeDefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a matrix has orthonormal columns, rows, or both.

## Details

- `OrthogonalMatrixQ(A, tolOrOptions?)` checks `Aᵀ·A ≈ I` for a wide-or-square matrix and `A·Aᵀ ≈ I` for a tall one, so orthonormal column groups count as orthogonal for rectangular inputs.
- The argument is a numeric tolerance or `{ tolerance, normalized }`; the default tolerance is `1e-12 · max(1, max|entry|²)` and `normalized: true` keeps the unit-check of the Gram product.

## Options

- `tolOrOptions` — a numeric tolerance, or `{ tolerance, normalized }`; `normalized: false` skips the unit-diagonal check of the Gram product and tests orthogonality alone.

## Examples

### Basic Examples

```ts
OrthogonalMatrixQ([
  [0, 1],
  [1, 0],
]); // => true
OrthogonalMatrixQ([
  [2, 0],
  [0, 2],
]); // => false
```

## See Also

[`NormalMatrixQ`](NormalMatrixQ.md) covers the general normal family, and [`qr`](../../../functions/factories/m-r/qr.md) builds orthonormal factors.
