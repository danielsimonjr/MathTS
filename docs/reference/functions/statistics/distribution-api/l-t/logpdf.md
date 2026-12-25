# logpdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logpdf(dist: Distribution, x: f64): f64
logpdf(dist: Distribution, x: readonly f64[] | Float64Array): f64[]
logpdf(dist: MultivariateDistribution, x: number[]): f64
```

**See Also:** [`ccdf`](../b-i/ccdf.md) · [`cdf`](../b-i/cdf.md) · [`centralMomentGeneratingFunction`](../b-i/centralMomentGeneratingFunction.md) · [`characteristicFunction`](../b-i/characteristicFunction.md) · [`cumulant`](../b-i/cumulant.md) · [`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](../b-i/factorialMomentGeneratingFunction.md) · [`hazardFunction`](../b-i/hazardFunction.md)
<!-- END GENERATED -->

Log density of `dist` at `x`.

## Details

- `logpdf(dist, x)` evaluates the object form; the MATLAB name form broadcasts like `pdf`.

## Examples

### Basic Examples

```ts
logpdf(normalDist(0, 1), 0); // => -0.9189385332046727
```

## See Also

{pdf@distribution-api} exponentiates it.
