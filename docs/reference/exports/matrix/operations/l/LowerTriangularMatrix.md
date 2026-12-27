# LowerTriangularMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/mathematica-builders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/mathematica-builders.ts)

**Surfaces:** functions export

**Usage**

```ts
LowerTriangularMatrix(A: ComplexOrRealMatrixInput, k?: number): number[][] | Complex[][]
```

**See Also:** [`BlockLowerTriangularMatrix`](../a-b/BlockLowerTriangularMatrix.md) · [`BlockUpperTriangularMatrix`](../a-b/BlockUpperTriangularMatrix.md) · [`CauchyMatrix`](../c-1/CauchyMatrix.md) · [`HermitianMatrix`](../f-h/HermitianMatrix.md) · [`JordanMatrix`](../i-j/JordanMatrix.md) · [`OrthogonalMatrix`](../n-o/OrthogonalMatrix.md) · [`PermutationMatrix`](../p-1/PermutationMatrix.md) · [`ReflectionMatrix`](../q-r/ReflectionMatrix.md)
<!-- END GENERATED -->

Build a lower-triangular matrix from one triangle of the input.

## Details

- `LowerTriangularMatrix(A, k?)` returns `A` with entries above the `k`-th superdiagonal zeroed (`k = 0` by default keeps the diagonal); a real input gives real entries, and a complex input promotes the whole result to `Complex` entries.
- The input must be finite.

## Options

- `k` — keep entries up to `k` superdiagonals above the diagonal (default `0`).

## Examples

### Basic Examples

```ts
LowerTriangularMatrix([
  [1, 2],
  [3, 4],
]); // => [[1, 0], [3, 4]]
```

### Scope

```ts
LowerTriangularMatrix(
  [
    [1, 2],
    [3, 4],
  ],
  1
); // => [[1, 2], [3, 4]]
```

## See Also

[`UpperTriangularMatrix`](../t-u/UpperTriangularMatrix.md) mirrors the other triangle, and [`LowerTriangularMatrixQ`](LowerTriangularMatrixQ.md) tests the shape.

## See Also

[`UpperTriangularMatrix`](../t-u/UpperTriangularMatrix.md) mirrors the other triangle, and [`LowerTriangularMatrixQ`](LowerTriangularMatrixQ.md) tests the shape.
