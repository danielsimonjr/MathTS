# sparseBmat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
sparseBmat(blocks: ReadonlyArray<readonly SparseBlockEntry[]>): SparseMatrix
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../n-o/nnz.md) · [`nonzeros`](../n-o/nonzeros.md) · [`spalloc`](spalloc.md) · [`sparseBlockDiag`](sparseBlockDiag.md) · [`sparseEye`](../s-2/sparseEye.md) · [`sparseFind`](../s-2/sparseFind.md)
<!-- END GENERATED -->

Assemble a sparse matrix from a 2-D grid of blocks.

## Details

- `sparseBmat(blocks)` concatenates the block grid (row-major): a `null` or missing cell contributes a zero block, and every block in one block row must share its row count and one block column its column count.

## Options

- None.

## Examples

### Basic Examples

```ts
const s = sparseBmat([
  [
    [
      [1, 0],
      [0, 2],
    ],
  ],
  [[[3, 4]]],
]);
s.toArray(); // => [[1, 0], [0, 2], [3, 4]]
```

## See Also

[`sparseBlockDiag`](sparseBlockDiag.md) is the diagonal special case.
