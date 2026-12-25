# UpperTriangularMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
UpperTriangularMatrixQ(A: ComplexOrRealMatrixInput, tolOrOptions?: number | TriangularPredicateOptions): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](../g-i/IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../j-l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../m-n/NegativeDefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a matrix is upper triangular (within tolerance and offset `k`).

## Details

- `UpperTriangularMatrixQ(A, tolOrOptions?)` returns `true` when every entry below the `k`-th subdiagonal has magnitude at most `tol` (a plain number or `{ tol, k }`; the default relative tolerance scales with the largest entry).
- An empty or non-finite matrix returns `false`.

## Options

- `tolOrOptions.tol` — absolute tolerance.
- `tolOrOptions.k` — allow nonzero entries down to `k` subdiagonals (default `0`).

## Examples

### Basic Examples

```ts
UpperTriangularMatrixQ([
  [1, 2],
  [0, 4],
]); // => true
UpperTriangularMatrixQ([
  [1, 2],
  [3, 4],
]); // => false
```

## See Also

[`istriu`](../g-i/istriu.md) is the SciPy spelling, and [`UpperTriangularMatrix`](UpperTriangularMatrix.md) builds the shape.
