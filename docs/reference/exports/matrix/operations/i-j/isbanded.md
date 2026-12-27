# isbanded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
isbanded(A: ComplexOrRealMatrixInput, lower: number, upper: number, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../f-h/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../n-o/NegativeDefiniteMatrixQ.md)
<!-- END GENERATED -->

Test the band structure of a matrix within a tolerance.

## Details

- `isbanded(A, lower, upper, tol?)` returns `true` when every nonzero entry sits within `lower` subdiagonals and `upper` superdiagonals of the diagonal, comparing against the absolute tolerance `tol` (default `0`).

## Options

- `tol` — absolute tolerance (default `0`).

## Examples

### Basic Examples

```ts
isbanded(
  [
    [1, 2, 0],
    [4, 5, 6],
    [0, 7, 8],
  ],
  1,
  1
); // => true
isbanded(
  [
    [1, 2, 3],
    [4, 5, 6],
    [0, 7, 8],
  ],
  0,
  1
); // => false
```

## See Also

[`isdiag`](isdiag.md), [`istriu`](istriu.md), and [`istril`](istril.md) fix one specific band shape each.
