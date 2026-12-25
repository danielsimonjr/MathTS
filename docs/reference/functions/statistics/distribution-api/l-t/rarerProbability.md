# rarerProbability

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rarerProbability(dist: Distribution, x: f64): f64
```

**See Also:** [`ccdf`](../b-i/ccdf.md) · [`cdf`](../b-i/cdf.md) · [`centralMomentGeneratingFunction`](../b-i/centralMomentGeneratingFunction.md) · [`characteristicFunction`](../b-i/characteristicFunction.md) · [`cumulant`](../b-i/cumulant.md) · [`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](../b-i/factorialMomentGeneratingFunction.md) · [`hazardFunction`](../b-i/hazardFunction.md)
<!-- END GENERATED -->

Probability of a value whose density is at most the one at `x` (Wolfram).

## Details

- A discrete law sums `pmf(k)` over every mass at most the one at `x`; a continuous unimodal law finds the density-level crossing points and adds the tail probabilities `cdf(xL) + sf(xR)`, so the result never falls below a two-sided tail.

## Examples

### Basic Examples

```ts
rarerProbability(normalDist(0, 1), 2); // => 0.02275013194817932
```

## See Also

[`learnDistribution`](../../learned-distributions/l/learnDistribution.md) estimates it from draws instead.
