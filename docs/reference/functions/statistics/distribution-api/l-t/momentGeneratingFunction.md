# momentGeneratingFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
momentGeneratingFunction(dist: Distribution, t: f64): f64
```

**See Also:** [`ccdf`](../b-i/ccdf.md) · [`cdf`](../b-i/cdf.md) · [`centralMomentGeneratingFunction`](../b-i/centralMomentGeneratingFunction.md) · [`characteristicFunction`](../b-i/characteristicFunction.md) · [`cumulant`](../b-i/cumulant.md) · [`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](../b-i/factorialMomentGeneratingFunction.md) · [`hazardFunction`](../b-i/hazardFunction.md)
<!-- END GENERATED -->

Moment generating function `E[exp(t X)]` of `dist` (Wolfram).

## Details

- `momentGeneratingFunction(dist, t)` is `Infinity` where the expectation diverges; the cumulant form keeps finite closed values there.

## Examples

### Basic Examples

```ts
momentGeneratingFunction(normalDist(0, 1), 1); // => 1.6487212707001282
```

## See Also

[`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) is its logarithm.
