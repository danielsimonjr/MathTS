# spdiags

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
spdiags(data: readonly number[] | ReadonlyArray<readonly number[] | Float64Array>, diagsOffsets: number | readonly number[], m?: number, n?: number): SparseMatrix
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../m-n/nnz.md) · [`nonzeros`](../m-n/nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-1/sparseEye.md)
<!-- END GENERATED -->

Build a sparse matrix from an m × n grid of diagonals.

## Details

- `spdiags(data, offsets, m?, n?)` fills diagonal `k` from `data` row `d` (offsets `[k...]`), placing `data[d][j]` at the entry with column `j` and row `j - k` (the SciPy convention); the shape defaults to `min(rows of data, length)`-style square when `m`, `n` are omitted.
- Stored zeros drop, and the data row count must match the offsets count.

## Options

- None.

## Examples

### Basic Examples

```ts
spdiags([[2, 3]], [0], 2, 2).toArray(); // => [[2, 0], [0, 3]]
```

## See Also

[`diags`](../d/diags.md) is the MATLAB-style sibling, and [`sparseEye`](../s-1/sparseEye.md) the plain diagonal.
