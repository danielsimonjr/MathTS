# inverseCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
inverseCDF(dist: Distribution, p: f64): f64
inverseCDF(dist: Distribution, p: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](ccdf.md) · [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md)
<!-- END GENERATED -->

Finds a quantile of a distribution at cumulative probability `p`.

## Details

- For a discrete law the cumulative probability can jump past `p`. An interior probability selects the smallest supported value whose CDF is at least `p`. Probabilities outside `[0, 1]` give NaN.

## Examples

### Basic Examples

```ts
inverseCDF(normalDist(0, 1), 0.975); // => 1.959963984540054
```

## See Also

[`cdf`](cdf.md) is the forward form; [`isf`](isf.md) inverts the survival.
