# svdsketch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/eigh-svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/eigh-svd.ts)

**Surfaces:** functions export

**Usage**

```ts
svdsketch(A: LinalgMatrixInput, tol?: number, options?: SvdSketchOptions): SvdSketchResult
```

**See Also:** [`condeig`](../c-1/condeig.md) · [`eigh`](../e-f/eigh.md) · [`eigsK`](../e-f/eigsK.md) · [`eigvalsh`](../e-f/eigvalsh.md) · [`gsvd`](../g-i/gsvd.md) · [`svdappend`](svdappend.md) · [`svdvals`](../s-3/svdvals.md)
<!-- END GENERATED -->

Tolerance-driven adaptive randomized SVD sketch.

## Details

- `svdsketch(A, tol?, options?)` builds an orthonormal range basis by block randomized subspace iteration until `‖A − Q·Qᵀ·A‖_F / ‖A‖_F <= tol` (default `sqrt(eps)`) or the subspace cap, then returns `{ U, S, V, apxErr }` from the exact SVD of the reduced matrix.
- `options.maxSubspaceDimension` and `options.blockSize` size the loop.

## Options

- `tol` — relative Frobenius error target.
- `options.maxSubspaceDimension` — subspace cap (default `min(m, n)`).
- `options.blockSize` — per-step block width (default `min(16, min(m, n))`).

## Examples

### Basic Examples

```ts
const r = svdsketch(
  [
    [3, 0],
    [0, 1],
  ],
  0.1
);
typeof r.S; // => 'object'
```

## See Also

[`svdappend`](svdappend.md) updates an existing factorization, and [`svd`](svd.md) computes exactly.
