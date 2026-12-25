# sparseFind

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
sparseFind(A: SparseMatrixInput): SparseFindResult
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../m-n/nnz.md) · [`nonzeros`](../m-n/nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-1/sparseEye.md)
<!-- END GENERATED -->

List the stored nonzero triples of a sparse matrix.

## Details

- `sparseFind(A)` returns `{ rows, cols, values }` — parallel arrays of the stored nonzero entries in CSR row-major order (the MATLAB `find` triple form), with stored zeros dropped.

## Options

- None.

## Examples

### Basic Examples

```ts
sparseFind([
  [0, 5],
  [0, 0],
]).values; // => [5]
```

### Scope

```ts
sparseFind([
  [0, 5],
  [0, 0],
]).rows; // => [0]
```

## See Also

[`nonzeros`](../m-n/nonzeros.md) lists values only, and [`ArrayRules`](../a-b/ArrayRules.md) lists index-value rule pairs.
