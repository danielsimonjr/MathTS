# ppca

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/multivariate-decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/multivariate-decomposition.ts)

**Surfaces:** functions export

**Usage**

```ts
ppca(XInput: NativeMatrixInput<number[][]>, k: number, options?: PpcaOptions): PpcaResult
```

**See Also:** [`cmdscale`](../a-c/cmdscale.md) · [`factoran`](../f/factoran.md) · [`mdscale`](../m-o/mdscale.md) · [`nnmf`](../m-o/nnmf.md) · [`pcacov`](pcacov.md) · [`pcares`](pcares.md) · [`plsregress`](plsregress.md) · [`rotatefactors`](rotatefactors.md)
<!-- END GENERATED -->

Probabilistic principal component analysis.

## Details

- `ppca(X, k, options?)` fits the probabilistic PCA model of Tipping and Bishop to the observation matrix `X` (one row per observation) by expectation-maximization over `options` (`PpcaOptions`), reporting `{ coeff, score, pcvar, mu, v, W, latentScores, logLikelihood }`.
- `latentScores` are the posterior mean scores; `v` is the isotropic noise variance and `pcvar` the per-component variance share.

## Examples

### Basic Examples

```ts
const r = ppca(
  [
    [1, 2],
    [3, 4],
    [5, 6],
  ],
  1
);
[Math.round(r.pcvar * 1e12) / 1e12, Math.round(r.score[2][0] * 1e12) / 1e12];
// => [5.333333333333, 2.828427124746]
```

## See Also

[`pcacov`](pcacov.md) is the plain spectral decomposition.
