# issymmetric

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
issymmetric(A: ComplexOrRealMatrixInput, skewOrTol?: SkewFlag | number, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../f-h/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../n-o/NegativeDefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a matrix equals its transpose.

## Details

- `issymmetric(A, skewOrTol?, tol?)` returns `true` for `Aᵀ = A` within the tolerance; `skewOrTol: 'skew'` runs `Aᵀ = -A` instead (the diagonal must be `0`).
- The default tolerance `0` is exact.

## Options

- `skewOrTol` — `'skew'` flag or numeric tolerance.
- `tol` — tolerance when the second argument carried the skew flag.

## Examples

### Basic Examples

```ts
issymmetric([
  [1, 2],
  [2, 3],
]); // => true
issymmetric(
  [
    [0, 2],
    [-2, 0],
  ],
  'skew'
); // => true
```

## See Also

[`SymmetricMatrixQ`](../s-1/SymmetricMatrixQ.md) is the Mathematica spelling, and [`ishermitian`](ishermitian.md) conjugates.
