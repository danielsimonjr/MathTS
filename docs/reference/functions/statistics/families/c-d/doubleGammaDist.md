# doubleGammaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/real-line-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/real-line-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
doubleGammaDist(a: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`crystalBallDist`](crystalBallDist.md) · [`doubleParetoLogNormalDist`](doubleParetoLogNormalDist.md) · [`doubleWeibullDist`](doubleWeibullDist.md) · [`exGaussianDist`](../e-f/exGaussianDist.md) · [`expGammaDist`](../e-f/expGammaDist.md) · [`exponentialPowerDist`](../e-f/exponentialPowerDist.md) · [`fisherZDist`](../e-f/fisherZDist.md) · [`generalizedLogisticDist`](../g/generalizedLogisticDist.md)
<!-- END GENERATED -->

Double gamma distribution: `+-G` for a gamma variate `G` with an equally likely sign.

## Details

- The shape `a > 0` must be positive; `loc` finite and `scale` positive.
- `doubleGammaDist(1)` is the Laplace law.
- The variance is `a(a+1)`.

## Examples

### Basic Examples

```ts
doubleGammaDist(1).cdf(-1); // => 0.18393972058572083
doubleGammaDist(1).mean; // => 0
```

## See Also

[`gammaDist`](../g/gammaDist.md), [`laplaceDist`](../k-l/laplaceDist.md), [`doubleWeibullDist`](../c-d/doubleWeibullDist.md), and [`exponentialPowerDist`](../e-f/exponentialPowerDist.md).
