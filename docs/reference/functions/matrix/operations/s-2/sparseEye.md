# sparseEye

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
sparseEye(m: number, n?: number, k?: number): SparseMatrix
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../n-o/nnz.md) · [`nonzeros`](../n-o/nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseFind`](sparseFind.md)
<!-- END GENERATED -->

Build a sparse identity (or shifted identity) matrix.

## Details

- `sparseEye(m, n?, k?)` returns the `m × n` sparse matrix with ones on diagonal `k` (`0` = main, positive above, negative below) and zeros elsewhere; `n` defaults to `m` and `k` to `0`.

## Options

- `k` — diagonal offset (default `0`).

## Examples

### Basic Examples

```ts
sparseEye(2).toArray(); // => [[1, 0], [0, 1]]
```

## See Also

[`spdiags`](../s-2/spdiags.md) places specific diagonals, and [`spalloc`](../s-1/spalloc.md) reserves empty storage.
