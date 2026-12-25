# BlockUpperTriangularMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/mathematica-builders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/mathematica-builders.ts)

**Surfaces:** functions export

**Usage**

```ts
BlockUpperTriangularMatrix(blocks: ReadonlyArray<ReadonlyArray<ComplexOrRealMatrixInput>>): number[][] | Complex[][]
```

**See Also:** [`BlockLowerTriangularMatrix`](BlockLowerTriangularMatrix.md) · [`CauchyMatrix`](../c-1/CauchyMatrix.md) · [`HermitianMatrix`](../g-i/HermitianMatrix.md) · [`JordanMatrix`](../j-l/JordanMatrix.md) · [`LowerTriangularMatrix`](../j-l/LowerTriangularMatrix.md) · [`OrthogonalMatrix`](../o/OrthogonalMatrix.md) · [`PermutationMatrix`](../p-1/PermutationMatrix.md) · [`ReflectionMatrix`](../q-r/ReflectionMatrix.md)
<!-- END GENERATED -->

Assemble a block upper-triangular matrix from a grid of blocks.

## Details

- `BlockUpperTriangularMatrix(blocks)` assembles the k × k grid of blocks into one matrix with zeros below the block diagonal. Each block row `i` may hold the ragged list of its `k-i` triangle blocks, or the full `k` grid (entries outside the triangle are ignored).
- Diagonal blocks are required; heights and widths must be consistent across each block row and column, as in [`BlockLowerTriangularMatrix`](BlockLowerTriangularMatrix.md).
- Real blocks give a real result; any complex block promotes the whole result to `Complex` entries.

## Options

- None.

## Examples

### Basic Examples

```ts
BlockUpperTriangularMatrix([[[[1]], [[2]]], [[[3]]]]); // => [[1, 2], [0, 3]]
```

## See Also

[`BlockLowerTriangularMatrix`](BlockLowerTriangularMatrix.md) fills the lower triangle and [`UpperTriangularMatrix`](../t-u/UpperTriangularMatrix.md) builds a filled single-block upper-triangular list.
