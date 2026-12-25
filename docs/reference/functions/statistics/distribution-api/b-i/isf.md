# isf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isf(dist: Distribution, q: f64): f64
isf(dist: Distribution, q: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](ccdf.md) · [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md)
<!-- END GENERATED -->

Inverse survival function: `x` with `P(X > x) = p`.

## Details

- `isf(dist, p)` inverts the survival function; the object and the name forms both work.

## Examples

### Basic Examples

```ts
isf(normalDist(0, 1), 0.025); // => 1.959963984540054
```

## See Also

[`inverseCDF`](inverseCDF.md) inverts the cdf.
