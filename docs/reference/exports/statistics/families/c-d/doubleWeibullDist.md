# doubleWeibullDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/real-line-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/real-line-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
doubleWeibullDist(c: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`crystalBallDist`](crystalBallDist.md) · [`doubleGammaDist`](doubleGammaDist.md) · [`doubleParetoLogNormalDist`](doubleParetoLogNormalDist.md) · [`exGaussianDist`](../e-f/exGaussianDist.md) · [`expGammaDist`](../e-f/expGammaDist.md) · [`exponentialPowerDist`](../e-f/exponentialPowerDist.md) · [`fisherZDist`](../e-f/fisherZDist.md) · [`generalizedLogisticDist`](../g/generalizedLogisticDist.md)
<!-- END GENERATED -->

Double Weibull distribution: `+-W` for a Weibull variate `W` with an equally likely sign.

## Details

- The shape `c > 0` must be positive; `loc` finite and `scale` positive.
- The variance is `Gamma(1 + 2/c)`.

## Examples

### Basic Examples

```ts
doubleWeibullDist(2).variance; // => 1
doubleWeibullDist(2).mean; // => 0
```

## See Also

[`weibullDist`](../w-z/weibullDist.md), [`doubleGammaDist`](../c-d/doubleGammaDist.md), [`generalizedNormalDist`](../g/generalizedNormalDist.md), and [`exponentialPowerDist`](../e-f/exponentialPowerDist.md).
