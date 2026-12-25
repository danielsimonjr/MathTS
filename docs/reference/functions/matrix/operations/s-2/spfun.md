# spfun

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
spfun(fn: (value: number, row: number, col: number) => number, A: SparseMatrixInput): SparseMatrix
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../m-n/nnz.md) · [`nonzeros`](../m-n/nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-1/sparseEye.md)
<!-- END GENERATED -->

Apply a function to the stored nonzeros only.

## Details

- `spfun(fn, A)` maps `fn(value, row, col)` over the stored nonzero entries and drops the results that are `0`, keeping the sparsity pattern elsewhere unchanged; a non-numeric callback result throws.

## Options

- None.

## Examples

### Basic Examples

```ts
spfun(
  (v) => v * 2,
  [
    [2, 0],
    [0, 3],
  ]
).toArray(); // => [[4, 0], [0, 6]]
```

## See Also

[`spones`](spones.md) is the replace-by-one special case.
