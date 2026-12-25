# nnmf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/multivariate-decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/multivariate-decomposition.ts)

**Surfaces:** functions export

**Usage**

```ts
nnmf(AInput: NativeMatrixInput<number[][]>, k: number, options?: NnmfOptions): NnmfResult
```

**See Also:** [`cmdscale`](../a-c/cmdscale.md) · [`factoran`](../f/factoran.md) · [`mdscale`](mdscale.md) · [`pcacov`](../p-r/pcacov.md) · [`pcares`](../p-r/pcares.md) · [`plsregress`](../p-r/plsregress.md) · [`ppca`](../p-r/ppca.md) · [`rotatefactors`](../p-r/rotatefactors.md)
<!-- END GENERATED -->

Non-negative matrix factorization.

## Details

- `nnmf(A, k, options?)` factorizes the non-negative matrix `A` (one row per observation) into the `n x k` weight matrix `W` and the `k x p` basis matrix `H` by multiplicative updates (or alternating least squares per `options.AlsMethod`), reporting `{ W, H, D, iterations }` where `D` is the Frobenius reconstruction error.
- `options` follows `NnmfOptions` (algorithm, replication count, weighting).

## Examples

### Basic Examples

```ts
const r = nnmf(
  [
    [1, 2],
    [3, 4],
    [5, 6],
  ],
  1
);
Math.round(r.H[0][1] * 1e12) / 1e12; // => 0.784894538502
```

## See Also

[`ppca`](../p-r/ppca.md) and [`factoran`](../f/factoran.md) are the unconstrained-loadings decompositions.
