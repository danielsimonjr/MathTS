# istriu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
istriu(A: ComplexOrRealMatrixInput, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../f-h/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../n-o/NegativeDefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a matrix is upper triangular within a tolerance.

## Details

- `istriu(A, tol?)` returns `true` when every entry below the diagonal has magnitude at most `tol` (default `0`).

## Options

- `tol` — absolute tolerance (default `0`).

## Examples

### Basic Examples

```ts
istriu([
  [1, 2],
  [0, 4],
]); // => true
istriu([
  [1, 2],
  [3, 4],
]); // => false
```

## See Also

[`UpperTriangularMatrixQ`](../t-u/UpperTriangularMatrixQ.md) is the Mathematica spelling, and [`istril`](istril.md) mirrors it.
