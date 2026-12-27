# inverseSurvivalFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
inverseSurvivalFunction(dist: Distribution, q: f64): f64
inverseSurvivalFunction(dist: Distribution, q: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](ccdf.md) · [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md)
<!-- END GENERATED -->

Inverse survival function (the Wolfram name).

## Details

- `inverseSurvivalFunction(dist, p)` gives the `x` whose survival probability is `p`.

## Examples

### Basic Examples

```ts
inverseSurvivalFunction(normalDist(0, 1), 0.025); // => 1.959963984540054
```

## See Also

[`inverseCDF`](inverseCDF.md) is the cdf inverse.
