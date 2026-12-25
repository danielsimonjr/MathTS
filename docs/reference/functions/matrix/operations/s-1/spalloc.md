# spalloc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
spalloc(m: number, n: number, nzmax?: number): SparseMatrix
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../n-o/nnz.md) · [`nonzeros`](../n-o/nonzeros.md) · [`sparseBlockDiag`](sparseBlockDiag.md) · [`sparseBmat`](sparseBmat.md) · [`sparseEye`](../s-2/sparseEye.md) · [`sparseFind`](../s-2/sparseFind.md)
<!-- END GENERATED -->

Allocate an empty sparse matrix of given shape.

## Details

- `spalloc(m, n, nzmax?)` returns an `m × n` zero `SparseMatrix`, reserving `nzmax` slots logically; the shape must be nonnegative and `nzmax` a nonnegative integer.

## Options

- `nzmax` — reserved nonzero capacity (default `0`).

## Examples

### Basic Examples

```ts
const s = spalloc(3, 4, 5);
typeof s; // => 'object'
```

## See Also

[`sparseEye`](../s-2/sparseEye.md) and [`diags`](../d/diags.md) build populated sparse matrices directly.
