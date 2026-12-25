# sprand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
sprand(m: number, n: number, p: number, seed?: SparseRngSeed): SparseMatrix
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../n-o/nnz.md) · [`nonzeros`](../n-o/nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-1/sparseEye.md)
<!-- END GENERATED -->

Sparse random matrix with uniform entries.

## Details

- `sprand(m, n, p, seed?)` returns an `m × n` sparse matrix with about `p·m·n` nonzeros at distinct uniformly drawn positions, uniform values in `(0, 1)`; the optional seed pins the stream.

## Options

- `seed` — number or seed specification for reproducible runs.

## Examples

### Basic Examples

```ts
typeof sprand(2, 2, 0.5); // => 'object'
```

## See Also

[`sprandn`](sprandn.md) draws normal values, and [`density`](../d/density.md) measures what came out.
