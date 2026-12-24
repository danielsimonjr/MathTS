# crystalBallDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/real-line-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/real-line-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
crystalBallDist(beta: number, m: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`doubleGammaDist`](doubleGammaDist.md) · [`doubleParetoLogNormalDist`](doubleParetoLogNormalDist.md) · [`doubleWeibullDist`](doubleWeibullDist.md) · [`exGaussianDist`](../e-f/exGaussianDist.md) · [`expGammaDist`](../e-f/expGammaDist.md) · [`exponentialPowerDist`](../e-f/exponentialPowerDist.md) · [`fisherZDist`](../e-f/fisherZDist.md) · [`generalizedLogisticDist`](../g/generalizedLogisticDist.md)
<!-- END GENERATED -->

Crystal Ball distribution: a normal density continued below `-beta` as a power law.

## Details

- The transition distance `beta > 0` and the tail exponent `m > 1`.
- The moment of order `n` exists for `m > n + 1`.

## Examples

### Basic Examples

```ts
crystalBallDist(2, 3).cdf(-2); // => 0.0397872755569849
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`generalizedNormalDist`](../g/generalizedNormalDist.md), [`exponentialPowerDist`](../e-f/exponentialPowerDist.md), and [`doubleGammaDist`](../c-d/doubleGammaDist.md).
