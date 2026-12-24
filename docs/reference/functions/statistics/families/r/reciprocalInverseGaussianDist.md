# reciprocalInverseGaussianDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/lifetime-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/lifetime-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
reciprocalInverseGaussianDist(mu: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`inverseChiSquaredDist`](../h-j/inverseChiSquaredDist.md) · [`lindleyDist`](../k-l/lindleyDist.md) · [`maxwellDist`](../m/maxwellDist.md) · [`minStableDist`](../m/minStableDist.md) · [`reflectedWeibullDist`](reflectedWeibullDist.md) · [`shiftedExponentialDist`](../s/shiftedExponentialDist.md) · [`shiftedGammaDist`](../s/shiftedGammaDist.md) · [`shiftedGompertzDist`](../s/shiftedGompertzDist.md)
<!-- END GENERATED -->

Reciprocal inverse Gaussian distribution: the law of `1/Y` for an inverse Gaussian `Y` of mean `mu`.

## Details

- The mean `mu` must be positive; `loc` must be finite and `scale` positive.
- With `mu` the rate is `1/mu`; the mean is `1/mu + 1` and the variance is `1/mu + 2`.
- The CDF is the survival function of the inverse Gaussian at `1/x`.

## Examples

### Basic Examples

```ts
reciprocalInverseGaussianDist(2).mean; // => 1.5
reciprocalInverseGaussianDist(2).variance; // => 2.5
```

## See Also

[`invGaussDist`](../h-j/invGaussDist.md), [`inverseGammaDist`](../h-j/inverseGammaDist.md), [`inverseChiSquaredDist`](../h-j/inverseChiSquaredDist.md), and [`lindleyDist`](../k-l/lindleyDist.md).
