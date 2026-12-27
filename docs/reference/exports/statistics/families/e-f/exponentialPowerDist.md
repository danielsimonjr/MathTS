# exponentialPowerDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/real-line-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/real-line-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
exponentialPowerDist(kappa: number, mu?: number, sigma?: number): Distribution
```

**See Also:** [`crystalBallDist`](../c-d/crystalBallDist.md) · [`doubleGammaDist`](../c-d/doubleGammaDist.md) · [`doubleParetoLogNormalDist`](../c-d/doubleParetoLogNormalDist.md) · [`doubleWeibullDist`](../c-d/doubleWeibullDist.md) · [`exGaussianDist`](exGaussianDist.md) · [`expGammaDist`](expGammaDist.md) · [`fisherZDist`](fisherZDist.md) · [`generalizedLogisticDist`](../g/generalizedLogisticDist.md)
<!-- END GENERATED -->

Exponential power distribution.

## Details

- The shape `kappa > 0`, location `mu` (finite) and scale `sigma` (positive).
- The density is proportional to `exp(-(|x - mu|/sigma)^kappa / kappa)`.
- `kappa = 2` is the normal law with standard deviation `sigma`, and `kappa = 1` the Laplace law with scale `sigma`.

## Examples

### Basic Examples

```ts
exponentialPowerDist(2, 0, 3).std; // => 3
exponentialPowerDist(2, 0, 3).variance; // => 9
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`laplaceDist`](../k-l/laplaceDist.md), [`generalizedNormalDist`](../g/generalizedNormalDist.md), and [`smithBainDist`](../s/smithBainDist.md).
