# BlockLowerTriangularMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/mathematica-builders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/mathematica-builders.ts)

**Surfaces:** functions export

**Usage**

```ts
BlockLowerTriangularMatrix(blocks: ReadonlyArray<ReadonlyArray<ComplexOrRealMatrixInput>>): number[][] | Complex[][]
```

**See Also:** [`BlockUpperTriangularMatrix`](BlockUpperTriangularMatrix.md) · [`CauchyMatrix`](../c-1/CauchyMatrix.md) · [`HermitianMatrix`](../f-h/HermitianMatrix.md) · [`JordanMatrix`](../i-j/JordanMatrix.md) · [`LowerTriangularMatrix`](../l/LowerTriangularMatrix.md) · [`OrthogonalMatrix`](../n-o/OrthogonalMatrix.md) · [`PermutationMatrix`](../p-1/PermutationMatrix.md) · [`ReflectionMatrix`](../q-r/ReflectionMatrix.md)
<!-- END GENERATED -->

Assemble a block lower-triangular matrix from a grid of blocks.

## Details

- `BlockLowerTriangularMatrix(blocks)` assembles the k × k grid of blocks into one matrix with zeros above the block diagonal. Each block row `i` may hold the ragged list of its `i+1` triangle blocks, or the full `k` grid (entries outside the triangle are ignored).
- Diagonal blocks are required; every block's row count must equal that block row's diagonal height, and its column count that block column's diagonal width.
- Real blocks give a real result; any complex block promotes the whole result to `Complex` entries.

## Options

- None.

## Examples

### Basic Examples

```ts
BlockLowerTriangularMatrix([
  [
    [
      [1, 2],
      [3, 4],
    ],
  ],
  [
    [
      [5, 6],
      [7, 8],
    ],
    [
      [9, 0],
      [1, 1],
    ],
  ],
]); // => [[1, 2, 0, 0], [3, 4, 0, 0], [5, 6, 9, 0], [7, 8, 1, 1]]
```

## See Also

[`BlockUpperTriangularMatrix`](BlockUpperTriangularMatrix.md) fills the upper triangle, and [`LowerTriangularMatrix`](../j-l/LowerTriangularMatrix.md) builds a filled single-block lower-triangular list.
