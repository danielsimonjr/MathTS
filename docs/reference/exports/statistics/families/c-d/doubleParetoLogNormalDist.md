# doubleParetoLogNormalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/real-line-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/real-line-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
doubleParetoLogNormalDist(u: number, s: number, a: number, b: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`crystalBallDist`](crystalBallDist.md) · [`doubleGammaDist`](doubleGammaDist.md) · [`doubleWeibullDist`](doubleWeibullDist.md) · [`exGaussianDist`](../e-f/exGaussianDist.md) · [`expGammaDist`](../e-f/expGammaDist.md) · [`exponentialPowerDist`](../e-f/exponentialPowerDist.md) · [`fisherZDist`](../e-f/fisherZDist.md) · [`generalizedLogisticDist`](../g/generalizedLogisticDist.md)
<!-- END GENERATED -->

Double Pareto-lognormal distribution.

## Details

- The log location `u`, log standard deviation `s > 0`, and tail exponents `a > 0`, `b > 0`.
- The upper tail falls like `x^(-a-1)` and near 0 the density behaves like `x^(b-1)`.

## Examples

### Basic Examples

```ts
doubleParetoLogNormalDist(0, 1, 3, 2).mean; // => 1.6487212707001282
```

## See Also

[`logNormalDist`](../k-l/logNormalDist.md), [`paretoDist`](../p-q/paretoDist.md), [`logLaplaceDist`](../k-l/logLaplaceDist.md), and [`generalizedParetoDist`](../g/generalizedParetoDist.md).
