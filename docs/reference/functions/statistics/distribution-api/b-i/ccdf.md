# ccdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ccdf(dist: Distribution, x: f64): f64
ccdf(dist: Distribution, x: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md) · [`iccdf`](iccdf.md)
<!-- END GENERATED -->

Survival probability `P(X > x)` of `dist`.

## Details

- `ccdf(dist, x)` is the complement of the cdf, evaluated as the survival function for full tail accuracy.

## Examples

### Basic Examples

```ts
ccdf(normalDist(0, 1), 1.96); // => 0.02499789514822065
```

## See Also

{sf@distribution-api} is the same quantity; {cdf@distribution-api} is the mirror.
