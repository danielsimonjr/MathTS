# logLikelihood

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logLikelihood(dist: Distribution, data: ArrayLike<f64>): f64
```

**See Also:** [`ccdf`](../b-i/ccdf.md) · [`cdf`](../b-i/cdf.md) · [`centralMomentGeneratingFunction`](../b-i/centralMomentGeneratingFunction.md) · [`characteristicFunction`](../b-i/characteristicFunction.md) · [`cumulant`](../b-i/cumulant.md) · [`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](../b-i/factorialMomentGeneratingFunction.md) · [`hazardFunction`](../b-i/hazardFunction.md)
<!-- END GENERATED -->

Log-likelihood `sum_i log f(x_i)` of the data under `dist`.

## Details

- `logLikelihood(dist, data)` sums the log densities (Wolfram `LogLikelihood`).

## Examples

### Basic Examples

```ts
logLikelihood(normalDist(0, 1), [0]); // => -0.9189385332046727
```

## See Also

[`nnlf`](nnlf.md) negates it; [`negloglik`](../../likelihood-estimation/m-p/negloglik.md) reads a fit.
