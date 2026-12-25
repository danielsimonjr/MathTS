# logsf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logsf(dist: Distribution, x: f64): f64
logsf(dist: Distribution, x: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](../b-i/ccdf.md) · [`cdf`](../b-i/cdf.md) · [`centralMomentGeneratingFunction`](../b-i/centralMomentGeneratingFunction.md) · [`characteristicFunction`](../b-i/characteristicFunction.md) · [`cumulant`](../b-i/cumulant.md) · [`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](../b-i/factorialMomentGeneratingFunction.md) · [`hazardFunction`](../b-i/hazardFunction.md)
<!-- END GENERATED -->

Log survival function `log P(X > x)`.

## Details

- `logsf(dist, x)` stays accurate in the far tail, where the plain `sf` underflows.

## Examples

### Basic Examples

```ts
logsf(normalDist(0, 1), 10); // => -53.23128515051247
```

## See Also

{sf@distribution-api} exponentiates it; {logccdf@distribution-api} is the same quantity.
