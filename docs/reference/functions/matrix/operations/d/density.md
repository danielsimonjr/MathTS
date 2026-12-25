# density

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
density(A: SparseMatrixInput): number
```

**See Also:** [`diags`](diags.md) · [`nnz`](../n-o/nnz.md) · [`nonzeros`](../n-o/nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-2/sparseEye.md) · [`sparseFind`](../s-2/sparseFind.md)
<!-- END GENERATED -->

Fraction of stored nonzero entries in a sparse matrix.

## Details

- `density(A)` returns `nnz(A) / (rows · cols)`; a `DenseMatrix` input counts its nonzero entries directly, a sparse input its stored structure.
- An empty matrix returns `0`.

## Options

- None.

## Examples

### Basic Examples

```ts
density([
  [1, 0],
  [0, 0],
]); // => 0.25
```

## See Also

[`nnz`](../n-o/nnz.md) counts and [`spalloc`](../s-1/spalloc.md) reserves the storage.
