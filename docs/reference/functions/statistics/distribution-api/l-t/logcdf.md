# logcdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logcdf(dist: Distribution, x: f64): f64
logcdf(dist: Distribution, x: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](../b-i/ccdf.md) · [`cdf`](../b-i/cdf.md) · [`centralMomentGeneratingFunction`](../b-i/centralMomentGeneratingFunction.md) · [`characteristicFunction`](../b-i/characteristicFunction.md) · [`cumulant`](../b-i/cumulant.md) · [`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](../b-i/factorialMomentGeneratingFunction.md) · [`hazardFunction`](../b-i/hazardFunction.md)
<!-- END GENERATED -->

Log cumulative probability `log P(X <= x)`.

## Details

- `logcdf(dist, x)` keeps the tail accuracy of the log space, where the plain cdf underflows.

## Examples

### Basic Examples

```ts
logcdf(normalDist(0, 1), -10); // => -53.23128515051247
```

## See Also

{cdf@distribution-api} exponentiates it; {logccdf@distribution-api} is the survival mirror.
