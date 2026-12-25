# spones

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
spones(A: SparseMatrixInput): SparseMatrix
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../m-n/nnz.md) · [`nonzeros`](../m-n/nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-1/sparseEye.md)
<!-- END GENERATED -->

Replace stored nonzeros with ones.

## Details

- `spones(A)` returns the sparse matrix of the same pattern with every stored nonzero set to `1`.

## Options

- None.

## Examples

### Basic Examples

```ts
spones([
  [2, 0],
  [0, 3],
]).toArray(); // => [[1, 0], [0, 1]]
```

## See Also

[`spfun`](spfun.md) runs a general callback, and [`sprank`](sprank.md) counts the structural rank of this pattern.
