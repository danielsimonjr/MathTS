# sparseBlockDiag

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
sparseBlockDiag(matrices: readonly SparseMatrixInput[]): SparseMatrix
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../n-o/nnz.md) · [`nonzeros`](../n-o/nonzeros.md) · [`spalloc`](spalloc.md) · [`sparseBmat`](sparseBmat.md) · [`sparseEye`](../s-2/sparseEye.md) · [`sparseFind`](../s-2/sparseFind.md)
<!-- END GENERATED -->

Stack matrices into one sparse block-diagonal matrix.

## Details

- `sparseBlockDiag(matrices)` builds the sparse block-diagonal matrix with each input along the diagonal in order; `null` and empty inputs are not allowed here (unlike `sparseBmat`), and an empty list gives a 0 × 0 matrix.

## Options

- None.

## Examples

### Basic Examples

```ts
const s = sparseBlockDiag([
  [
    [1, 0],
    [0, 2],
  ],
  [[3]],
]);
s.toArray(); // => [[1, 0, 0], [0, 2, 0], [0, 0, 3]]
```

## See Also

[`sparseBmat`](sparseBmat.md) lays out a full block grid, and [`BlockLowerTriangularMatrix`](../a-b/BlockLowerTriangularMatrix.md) builds dense block triangles.
