# pmf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pmf(dist: Distribution, k: f64): f64
pmf(dist: Distribution, k: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](../b-i/ccdf.md) · [`cdf`](../b-i/cdf.md) · [`centralMomentGeneratingFunction`](../b-i/centralMomentGeneratingFunction.md) · [`characteristicFunction`](../b-i/characteristicFunction.md) · [`cumulant`](../b-i/cumulant.md) · [`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](../b-i/factorialMomentGeneratingFunction.md) · [`hazardFunction`](../b-i/hazardFunction.md)
<!-- END GENERATED -->

Probability mass of `dist` at `x`.

## Details

- `pmf(dist, x)` evaluates the object form; the MATLAB name form takes the family and its parameters, as `pdf` does.

## Examples

### Basic Examples

```ts
pmf(poissonDist(2), 1); // => 0.2706705664732254
```

## See Also

{pdf@distribution-api} is the general form; {cdf@distribution-api} accumulates it.
