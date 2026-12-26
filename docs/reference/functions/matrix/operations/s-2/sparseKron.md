# sparseKron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
sparseKron(A: SparseMatrixInput, B: SparseMatrixInput): SparseMatrix
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../n-o/nnz.md) · [`nonzeros`](../n-o/nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-1/sparseEye.md)
<!-- END GENERATED -->

Sparse Kronecker product of two matrices.

## Details

- `sparseKron(A, B)` builds the block matrix `A ⊗ B` (each entry of `A` times the whole `B`), keeping the nonzero structure only where both factors are nonzero; an empty factor gives the zero matrix of the product shape.

## Options

- None.

## Examples

### Basic Examples

```ts
sparseKron(
  [[2]],
  [
    [1, 0],
    [0, 3],
  ]
).toArray(); // => [[2, 0], [0, 6]]
```

## See Also

[`sparseKronsum`](sparseKronsum.md) adds the complementary term, and [`kron`](../../../functions/factories/i-l/kron.md) in the `functions` package is the dense entry.
