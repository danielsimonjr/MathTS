# sprandn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
sprandn(m: number, n: number, p: number, seed?: SparseRngSeed): SparseMatrix
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../n-o/nnz.md) · [`nonzeros`](../n-o/nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-1/sparseEye.md)
<!-- END GENERATED -->

Sparse random matrix with normal entries.

## Details

- `sprandn(m, n, p, seed?)` behaves like `sprand` but draws the nonzero values from a standard normal distribution.

## Options

- `seed` — number or seed specification for reproducible runs.

## Examples

### Basic Examples

```ts
typeof sprandn(2, 2, 0.5); // => 'object'
```

## See Also

[`sprand`](sprand.md) draws uniform values.
