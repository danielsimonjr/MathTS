# nnlf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nnlf(dist: Distribution, data: ArrayLike<f64>): f64
```

**See Also:** [`ccdf`](../b-i/ccdf.md) · [`cdf`](../b-i/cdf.md) · [`centralMomentGeneratingFunction`](../b-i/centralMomentGeneratingFunction.md) · [`characteristicFunction`](../b-i/characteristicFunction.md) · [`cumulant`](../b-i/cumulant.md) · [`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](../b-i/factorialMomentGeneratingFunction.md) · [`hazardFunction`](../b-i/hazardFunction.md)
<!-- END GENERATED -->

Negative log-likelihood `-sum_i log f(x_i)` (the SciPy name).

## Details

- The score adds the negative log-density or negative log-mass over the observations. Compare candidate parameters on the same sample. A lower score means a larger likelihood.

## Examples

### Basic Examples

```ts
nnlf(normalDist(0, 1), [0]); // => 0.9189385332046727
```

## See Also

[`logLikelihood`](logLikelihood.md) is unsigned; [`mle`](../../likelihood-estimation/m-p/mle.md) minimizes it over parameters.
