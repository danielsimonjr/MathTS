# expGammaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/real-line-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/real-line-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
expGammaDist(kappa: number, theta?: number, mu?: number): Distribution
```

**See Also:** [`crystalBallDist`](../c-d/crystalBallDist.md) · [`doubleGammaDist`](../c-d/doubleGammaDist.md) · [`doubleParetoLogNormalDist`](../c-d/doubleParetoLogNormalDist.md) · [`doubleWeibullDist`](../c-d/doubleWeibullDist.md) · [`exGaussianDist`](exGaussianDist.md) · [`exponentialPowerDist`](exponentialPowerDist.md) · [`fisherZDist`](fisherZDist.md) · [`generalizedLogisticDist`](../g/generalizedLogisticDist.md)
<!-- END GENERATED -->

Exp-gamma distribution: the law of `mu + theta ln G` for a gamma variate `G`.

## Details

- The shape `kappa > 0`, scale `theta > 0` and location `mu` (finite).
- The mean is `mu + theta psi(kappa)`; `expGammaDist(1).mean` is `-gamma` (Euler's constant).

## Examples

### Basic Examples

```ts
expGammaDist(1).mean; // => -0.5772156649015342
expGammaDist(1).variance; // => 1.6449340668482264
```

## See Also

[`gammaDist`](../g/gammaDist.md), [`logGammaDist`](../k-l/logGammaDist.md), [`logOfGammaDist`](../k-l/logOfGammaDist.md), and [`gumbelDist`](../g/gumbelDist.md).
