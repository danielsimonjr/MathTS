# ilogccdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ilogccdf(dist: Distribution, logq: f64): f64
ilogccdf(dist: Distribution, logq: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](ccdf.md) · [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md)
<!-- END GENERATED -->

Inverse of the log survival function: `x` with `log P(X > x) = lp`.

## Details

- `ilogccdf(dist, lp)` reads the tail quantile from the log survival probability.

## Examples

### Basic Examples

```ts
ilogccdf(normalDist(0, 1), Math.log(0.025)); // => 1.959963984540054
```

## See Also

{ilogcdf@distribution-api} is the cdf mirror.
