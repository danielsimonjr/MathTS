# nnz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
nnz(A: SparseMatrixInput): number
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nonzeros`](nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-2/sparseEye.md) · [`sparseFind`](../s-2/sparseFind.md)
<!-- END GENERATED -->

Count the nonzero entries of a matrix.

## Details

- `nnz(A)` counts stored nonzeros: a `DenseMatrix` input scans every entry, a sparse input its stored structure (stored values equal to 0 also drop out).

## Options

- None.

## Examples

### Basic Examples

```ts
nnz([
  [1, 0],
  [0, 2],
]); // => 2
```

## See Also

[`nonzeros`](nonzeros.md) lists the values and [`density`](../d/density.md) their fraction.
