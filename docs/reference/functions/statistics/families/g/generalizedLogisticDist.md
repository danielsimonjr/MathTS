# generalizedLogisticDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/real-line-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/real-line-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
generalizedLogisticDist(c: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`crystalBallDist`](../c-d/crystalBallDist.md) · [`doubleGammaDist`](../c-d/doubleGammaDist.md) · [`doubleParetoLogNormalDist`](../c-d/doubleParetoLogNormalDist.md) · [`doubleWeibullDist`](../c-d/doubleWeibullDist.md) · [`exGaussianDist`](../e-f/exGaussianDist.md) · [`expGammaDist`](../e-f/expGammaDist.md) · [`exponentialPowerDist`](../e-f/exponentialPowerDist.md) · [`fisherZDist`](../e-f/fisherZDist.md)
<!-- END GENERATED -->

Generalized logistic distribution (type I).

## Details

- The shape `c > 0` must be positive; `loc` finite and `scale` positive.
- The CDF is `(1 + exp(-x))^(-c)`.

## Examples

### Basic Examples

```ts
generalizedLogisticDist(2).cdf(0); // => 0.25
generalizedLogisticDist(2).mean; // => 1
```

## See Also

[`logisticDist`](../k-l/logisticDist.md), [`generalizedHalfLogisticDist`](../g/generalizedHalfLogisticDist.md), [`hyperbolicSecantDist`](../h-j/hyperbolicSecantDist.md), and [`logLogisticDist`](../k-l/logLogisticDist.md).
