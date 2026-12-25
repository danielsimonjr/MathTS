# LowerTriangularMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
LowerTriangularMatrixQ(A: ComplexOrRealMatrixInput, tolOrOptions?: number | TriangularPredicateOptions): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../f-h/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](../i-j/IndefiniteMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../n-o/NegativeDefiniteMatrixQ.md) · [`NegativeSemidefiniteMatrixQ`](../n-o/NegativeSemidefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a matrix is lower triangular (within tolerance and offset `k`).

## Details

- `LowerTriangularMatrixQ(A, tolOrOptions?)` returns `true` when every entry above the `k`-th superdiagonal has magnitude at most `tol`.
- The plain-number argument is the tolerance; `{ tol, k }` sets both. The default tolerance is relative to the largest entry magnitude (`1e-12 · max(1, max|entry|)`).
- An empty matrix, a non-finite one, or a `NaN`-holding one returns `false`.

## Options

- `tolOrOptions.tol` — absolute tolerance.
- `tolOrOptions.k` — allow nonzero entries up to `k` superdiagonals above the diagonal (default `0`).

## Examples

### Basic Examples

```ts
LowerTriangularMatrixQ([
  [1, 0],
  [3, 4],
]); // => true
LowerTriangularMatrixQ([
  [1, 2],
  [3, 4],
]); // => false
```

### Scope

```ts
LowerTriangularMatrixQ(
  [
    [1, 2],
    [3, 4],
  ],
  2
); // => true
```

## See Also

[`istril`](../i-j/istril.md) is the SciPy spelling, and [`LowerTriangularMatrix`](LowerTriangularMatrix.md) builds the shape.
