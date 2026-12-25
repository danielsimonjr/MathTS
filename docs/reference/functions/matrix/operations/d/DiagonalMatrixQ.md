# DiagonalMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
DiagonalMatrixQ(A: ComplexOrRealMatrixInput, tolOrOptions?: number | TriangularPredicateOptions): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalizableMatrixQ`](DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](../g-i/IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../j-l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../m-n/NegativeDefiniteMatrixQ.md) · [`NegativeSemidefiniteMatrixQ`](../m-n/NegativeSemidefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a matrix is diagonal.

## Details

- `DiagonalMatrixQ(A, tolOrOptions?)` returns `true` when every off-diagonal entry has magnitude at most the tolerance.
- The default tolerance is `0` (exact); `{ tol: v }` or a plain number sets it absolutely, and `{ skew: true }` additionally accepts a skew-diagonal check.
- The input must be square; non-finite entries make the test `false` except for exact-zero diagonals... a non-finite entry compares as unequal, so the test is `false`.

## Options

- `tolOrOptions.tol` — absolute off-diagonal tolerance (default `0`).
- `tolOrOptions.skew` — accept `A[i][j] = -A[j][i]` off the diagonal when `true`.

## Examples

### Basic Examples

```ts
DiagonalMatrixQ([
  [3, 0],
  [0, 5],
]); // => true
DiagonalMatrixQ([
  [3, 1],
  [0, 5],
]); // => false
```

### Scope

```ts
DiagonalMatrixQ(
  [
    [3, 0],
    [0, 5],
  ],
  { tolerance: 1 }
); // => true
```

## See Also

[`isdiag`](../g-i/isdiag.md) is the SciPy spelling, and [`SquareMatrixQ`](../s-1/SquareMatrixQ.md) tests the shape alone.
