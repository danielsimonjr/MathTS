# UpperTriangularMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/mathematica-builders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/mathematica-builders.ts)

**Surfaces:** functions export

**Usage**

```ts
UpperTriangularMatrix(A: ComplexOrRealMatrixInput, k?: number): number[][] | Complex[][]
```

**See Also:** [`BlockLowerTriangularMatrix`](../a-b/BlockLowerTriangularMatrix.md) · [`BlockUpperTriangularMatrix`](../a-b/BlockUpperTriangularMatrix.md) · [`CauchyMatrix`](../c-1/CauchyMatrix.md) · [`HermitianMatrix`](../f-h/HermitianMatrix.md) · [`JordanMatrix`](../i-j/JordanMatrix.md) · [`LowerTriangularMatrix`](../l/LowerTriangularMatrix.md) · [`OrthogonalMatrix`](../n-o/OrthogonalMatrix.md) · [`PermutationMatrix`](../p-1/PermutationMatrix.md)
<!-- END GENERATED -->

Build an upper-triangular matrix from one triangle of the input.

## Details

- `UpperTriangularMatrix(A, k?)` returns `A` with entries below the `k`-th subdiagonal zeroed (`k = 0` by default keeps the diagonal); a real input gives real entries, and a complex input promotes the whole result to `Complex` entries.

## Options

- `k` — keep entries from `k` subdiagonals below the diagonal (default `0`).

## Examples

### Basic Examples

```ts
UpperTriangularMatrix([
  [1, 2],
  [3, 4],
]); // => [[1, 2], [0, 4]]
```

### Scope

```ts
UpperTriangularMatrix(
  [
    [1, 2],
    [3, 4],
  ],
  -1
); // => [[1, 2], [3, 4]]
```

## See Also

[`LowerTriangularMatrix`](../j-l/LowerTriangularMatrix.md) mirrors the other triangle and [`UpperTriangularMatrixQ`](UpperTriangularMatrixQ.md) tests the shape.
