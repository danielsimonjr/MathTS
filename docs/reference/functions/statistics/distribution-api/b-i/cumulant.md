# cumulant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cumulant(dist: Distribution, order: number): f64
```

**See Also:** [`ccdf`](ccdf.md) · [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md) · [`iccdf`](iccdf.md)
<!-- END GENERATED -->

A named cumulant of `dist`.

## Details

- `cumulant(dist, n)` gives the n-th cumulant; the first two are the mean and the variance, and the higher ones build the standardized shape statistics.

## Examples

### Basic Examples

```ts
cumulant(normalDist(0, 1), 2); // => 1
```

## See Also

[`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) generates the sequence.
