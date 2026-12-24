# generalizedNormalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/real-line-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/real-line-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
generalizedNormalDist(beta: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`crystalBallDist`](../c-d/crystalBallDist.md) · [`doubleGammaDist`](../c-d/doubleGammaDist.md) · [`doubleParetoLogNormalDist`](../c-d/doubleParetoLogNormalDist.md) · [`doubleWeibullDist`](../c-d/doubleWeibullDist.md) · [`exGaussianDist`](../e-f/exGaussianDist.md) · [`expGammaDist`](../e-f/expGammaDist.md) · [`exponentialPowerDist`](../e-f/exponentialPowerDist.md) · [`fisherZDist`](../e-f/fisherZDist.md)
<!-- END GENERATED -->

Generalized normal distribution (Subbotin).

## Details

- The shape `beta > 0` must be positive; `loc` finite and `scale` positive.
- The density is proportional to `exp(-|x|^beta)`.
- `beta = 2` is the normal law and `beta = 1` the Laplace law.

## Examples

### Basic Examples

```ts
generalizedNormalDist(1).cdf(-1); // => 0.18393972058572083
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`laplaceDist`](../k-l/laplaceDist.md), [`exponentialPowerDist`](../e-f/exponentialPowerDist.md), and [`halfGeneralizedNormalDist`](../h-j/halfGeneralizedNormalDist.md).
