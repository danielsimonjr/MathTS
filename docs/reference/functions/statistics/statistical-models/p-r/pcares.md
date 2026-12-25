# pcares

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/multivariate-decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/multivariate-decomposition.ts)

**Surfaces:** functions export

**Usage**

```ts
pcares(XInput: NativeMatrixInput<number[][]>, ndim: number): PcaResResult
```

**See Also:** [`cmdscale`](../a-c/cmdscale.md) · [`factoran`](../f/factoran.md) · [`mdscale`](../m-o/mdscale.md) · [`nnmf`](../m-o/nnmf.md) · [`pcacov`](pcacov.md) · [`plsregress`](plsregress.md) · [`ppca`](ppca.md) · [`rotatefactors`](rotatefactors.md)
<!-- END GENERATED -->

Rank-truncated reconstruction and residuals of PCA.

## Details

- `pcares(X, ndim)` projects the observation matrix `X` onto its leading `ndim` principal components and returns `{ residuals, reconstructed }`: the `X - reconstructed` matrix and the rank-`ndim` approximation of each row.

## Examples

### Basic Examples

```ts
const r = pcares(
  [
    [1, 2],
    [3, 4],
    [5, 6],
  ],
  1
);
[Math.round(r.reconstructed[0][1] * 1e12) / 1e12, Math.round(r.residuals[1][0] * 1e12) / 1e12];
// => [2, 0]
```

## See Also

[`pcacov`](pcacov.md) runs the components on a covariance matrix directly.
