# ilogcdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ilogcdf(dist: Distribution, logp: f64): f64
ilogcdf(dist: Distribution, logp: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](ccdf.md) · [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md)
<!-- END GENERATED -->

Inverse of the log cdf: `x` with `log P(X <= x) = lp`.

## Details

- `ilogcdf(dist, lp)` reads the quantile from the log probability directly, so a far-tail `lp` like -745 never underflows on the way.

## Examples

### Basic Examples

```ts
ilogcdf(normalDist(0, 1), Math.log(0.975)); // => 1.959963984540054
```

## See Also

[`inverseCDF`](inverseCDF.md) takes the plain probability.
