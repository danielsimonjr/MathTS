# nonzeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
nonzeros(A: SparseMatrixInput): number[]
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](nnz.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-2/sparseEye.md) · [`sparseFind`](../s-2/sparseFind.md)
<!-- END GENERATED -->

List the nonzero entries of a sparse matrix in storage order.

## Details

- `nonzeros(A)` returns the stored values that differ from `0`, in CSR row-major order of the stored structure.

## Options

- None.

## Examples

### Basic Examples

```ts
nonzeros([
  [0, 5],
  [0, 0],
]); // => [5]
```

## See Also

[`nnz`](nnz.md) counts them, and [`ArrayRules`](../a-b/ArrayRules.md) lists index-value pairs.
