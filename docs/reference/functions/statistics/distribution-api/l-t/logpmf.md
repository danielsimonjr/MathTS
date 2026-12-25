# logpmf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logpmf(dist: Distribution, k: f64): f64
logpmf(dist: Distribution, k: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](../b-i/ccdf.md) · [`cdf`](../b-i/cdf.md) · [`centralMomentGeneratingFunction`](../b-i/centralMomentGeneratingFunction.md) · [`characteristicFunction`](../b-i/characteristicFunction.md) · [`cumulant`](../b-i/cumulant.md) · [`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](../b-i/factorialMomentGeneratingFunction.md) · [`hazardFunction`](../b-i/hazardFunction.md)
<!-- END GENERATED -->

Log mass of `dist` at `x`.

## Details

- `logpmf(dist, x)` evaluates the object form; the name form broadcasts like `pdf`.

## Examples

### Basic Examples

```ts
logpmf(poissonDist(2), 1); // => -1.3068528194400546
```

## See Also

{pmf@distribution-api} exponentiates it.
