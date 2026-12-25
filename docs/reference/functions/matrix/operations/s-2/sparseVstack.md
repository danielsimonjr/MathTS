# sparseVstack

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
sparseVstack(blocks: readonly SparseMatrixInput[]): SparseMatrix
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../n-o/nnz.md) · [`nonzeros`](../n-o/nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-1/sparseEye.md)
<!-- END GENERATED -->

Concatenate sparse matrices column-wise (one on top of the other).

## Details

- `sparseVstack(blocks)` builds the sparse vertical concatenation of a non-empty list sharing one column count; the row offsets shift each block's pointers.

## Options

- None.

## Examples

### Basic Examples

```ts
sparseVstack([[[1, 0]], [[2, 3]]]).toArray(); // => [[1, 0], [2, 3]]
```

## See Also

[`sparseHstack`](sparseHstack.md) stacks horizontally, and [`sparseBmat`](../s-1/sparseBmat.md) lays out a 2-D grid.
