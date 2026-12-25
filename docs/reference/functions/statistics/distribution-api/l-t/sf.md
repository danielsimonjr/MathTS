# sf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sf(dist: Distribution, x: f64): f64
sf(dist: Distribution, x: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](../b-i/ccdf.md) · [`cdf`](../b-i/cdf.md) · [`centralMomentGeneratingFunction`](../b-i/centralMomentGeneratingFunction.md) · [`characteristicFunction`](../b-i/characteristicFunction.md) · [`cumulant`](../b-i/cumulant.md) · [`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](../b-i/factorialMomentGeneratingFunction.md) · [`hazardFunction`](../b-i/hazardFunction.md)
<!-- END GENERATED -->

Survival function `P(X > x)` (Wolfram / SciPy `sf`).

## Details

- `sf(dist, x)` evaluates the object form; the name form broadcasts like `cdf`.

## Examples

### Basic Examples

```ts
sf(exponentialDist(1), 1); // => 0.36787944117144233
```

## See Also

[`survivalFunction`](survivalFunction.md) is the Wolfram name; [`isf`](../b-i/isf.md) inverts it.
