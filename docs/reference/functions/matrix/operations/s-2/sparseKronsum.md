# sparseKronsum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
sparseKronsum(A: SparseMatrixInput, B: SparseMatrixInput): SparseMatrix
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../n-o/nnz.md) · [`nonzeros`](../n-o/nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-1/sparseEye.md)
<!-- END GENERATED -->

Sparse Kronecker sum `A ⊗ I + I ⊗ B`.

## Details

- `sparseKronsum(A, B)` returns `I_B ⊗ A + B ⊗ I_A` for square `A`, `B`; a non-square input throws.

## Options

- None.

## Examples

### Basic Examples

```ts
sparseKronsum([[2]], [[3]]).toArray(); // => [[5]]
```

## See Also

[`sparseKron`](sparseKron.md) is the product form.
