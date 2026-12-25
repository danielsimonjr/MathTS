# sprandsym

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
sprandsym(n: number, p: number, opts?: SprandsymOptions): SparseMatrix
```

**See Also:** [`density`](../d/density.md) · [`diags`](../d/diags.md) · [`nnz`](../n-o/nnz.md) · [`nonzeros`](../n-o/nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-1/sparseEye.md)
<!-- END GENERATED -->

Sparse random symmetric matrix.

## Details

- `sprandsym(n, p, opts?)` builds a random symmetric `n × n` sparse matrix of approximate density `p` (MATLAB `sprandsym`); `opts.kind` picks `'normal'` (default) or `'uniform'` values, `opts.seed` pins the stream, and `opts.spd: true` raises the diagonal for strict diagonal dominance (a symmetric positive-definite result).

## Options

- `opts.kind` — `'normal'` (default) or `'uniform'`.
- `opts.seed` — reproducibility seed.
- `opts.spd` — enforce strict diagonal dominance when `true`.

## Examples

### Basic Examples

```ts
const s = sprandsym(3, 0.5);
typeof s; // => 'object'
```

## See Also

[`sprandn`](sprandn.md) builds the unsymmetric variant.
