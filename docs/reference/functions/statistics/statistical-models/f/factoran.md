# factoran

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/multivariate-decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/multivariate-decomposition.ts)

**Surfaces:** functions export

**Usage**

```ts
factoran(XInput: NativeMatrixInput<number[][]>, m: number, options?: FactoranOptions): FactoranResult
```

**See Also:** [`cmdscale`](../a-c/cmdscale.md) · [`mdscale`](../m-o/mdscale.md) · [`nnmf`](../m-o/nnmf.md) · [`pcacov`](../p-r/pcacov.md) · [`pcares`](../p-r/pcares.md) · [`plsregress`](../p-r/plsregress.md) · [`ppca`](../p-r/ppca.md) · [`rotatefactors`](../p-r/rotatefactors.md)
<!-- END GENERATED -->

Maximum-likelihood factor analysis.

## Details

- `factoran(X, m, options?)` fits the `m`-factor model to the observation matrix `X` (one row per observation) by maximum likelihood and returns `{ loadings, psi, T, stats, scores }`: the `p x m` loadings, the uniquenesses `psi`, the rotation matrix `T` (see [`rotatefactors`](../p-r/rotatefactors.md)), the estimation statistics (log-likelihood `loglike`, degrees of freedom `dfe`), and the factor `scores` per observation.
- `options` follows `FactoranOptions` (rotation, start values, weighting). More variables than factors is required (positive degrees of freedom).

## Examples

### Basic Examples

```ts
const r = factoran(
  [
    [1, 2, 1],
    [2, 3, 2],
    [3, 5, 3],
    [4, 5, 2],
    [5, 7, 4],
    [6, 8, 3],
  ],
  1
);
Math.round(r.loadings[0][0] * 1e12) / 1e12; // => 0.986049600028
```

## See Also

[`rotatefactors`](../p-r/rotatefactors.md) rotates the loadings, and [`ppca`](../p-r/ppca.md) is the related probabilistic decomposition.
