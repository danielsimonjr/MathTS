# exGaussianDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/real-line-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/real-line-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
exGaussianDist(K: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`crystalBallDist`](../c-d/crystalBallDist.md) · [`doubleGammaDist`](../c-d/doubleGammaDist.md) · [`doubleParetoLogNormalDist`](../c-d/doubleParetoLogNormalDist.md) · [`doubleWeibullDist`](../c-d/doubleWeibullDist.md) · [`expGammaDist`](expGammaDist.md) · [`exponentialPowerDist`](exponentialPowerDist.md) · [`fisherZDist`](fisherZDist.md) · [`generalizedLogisticDist`](../g/generalizedLogisticDist.md)
<!-- END GENERATED -->

Exponentially modified normal distribution: `Z + K E` for a standard normal `Z` and exponential `E`.

## Details

- The shape `K > 0` is the exponential mean in units of the normal standard deviation.
- The mean is `K` and the variance is `1 + K^2`.

## Examples

### Basic Examples

```ts
exGaussianDist(1.5).mean; // => 1.5
exGaussianDist(1.5).variance; // => 3.25
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`exponentialDist`](../e-f/exponentialDist.md), [`expGammaDist`](../e-f/expGammaDist.md), and [`skewNormalDist`](../s/skewNormalDist.md).
