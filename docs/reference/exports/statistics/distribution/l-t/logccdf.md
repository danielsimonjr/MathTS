# logccdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logccdf(dist: Distribution, x: f64): f64
logccdf(dist: Distribution, x: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](../b-i/ccdf.md) · [`cdf`](../b-i/cdf.md) · [`centralMomentGeneratingFunction`](../b-i/centralMomentGeneratingFunction.md) · [`characteristicFunction`](../b-i/characteristicFunction.md) · [`cumulant`](../b-i/cumulant.md) · [`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](../b-i/factorialMomentGeneratingFunction.md) · [`hazardFunction`](../b-i/hazardFunction.md)
<!-- END GENERATED -->

Log survival probability `log P(X > x)` (the SciPy `logccdf` name).

## Details

- Use the natural log of the upper tail to combine independent exceedance probabilities by addition. A direct log-tail calculation can stay finite after the CDF has rounded to 1.

## Examples

### Basic Examples

```ts
logccdf(normalDist(0, 1), 10); // => -53.23128515051247
```

## See Also

[`logsf`](logsf.md) is the Wolfram name.
