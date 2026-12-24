# fisherZDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/real-line-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/real-line-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
fisherZDist(n: number, m: number): Distribution
```

**See Also:** [`crystalBallDist`](../c-d/crystalBallDist.md) · [`doubleGammaDist`](../c-d/doubleGammaDist.md) · [`doubleParetoLogNormalDist`](../c-d/doubleParetoLogNormalDist.md) · [`doubleWeibullDist`](../c-d/doubleWeibullDist.md) · [`exGaussianDist`](exGaussianDist.md) · [`expGammaDist`](expGammaDist.md) · [`exponentialPowerDist`](exponentialPowerDist.md) · [`generalizedLogisticDist`](../g/generalizedLogisticDist.md)
<!-- END GENERATED -->

Fisher z distribution: the law of `ln(F)/2` for an F variate.

## Details

- The numerator `n` and denominator `m` degrees of freedom must be positive.
- It is the variance-stabilizing transform of the F distribution.

## Examples

### Basic Examples

```ts
fisherZDist(5, 5).cdf(0); // => 0.5
```

## See Also

[`fDist`](../e-f/fDist.md), [`betaPrimeDist`](../a-b/betaPrimeDist.md), [`chiSquaredDist`](../c-d/chiSquaredDist.md), and [`normalDist`](../n-o/normalDist.md).
