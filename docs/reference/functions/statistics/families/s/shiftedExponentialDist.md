# shiftedExponentialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/lifetime-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/lifetime-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
shiftedExponentialDist(mu?: number, theta?: number): Distribution
```

**See Also:** [`inverseChiSquaredDist`](../h-j/inverseChiSquaredDist.md) · [`lindleyDist`](../k-l/lindleyDist.md) · [`maxwellDist`](../m/maxwellDist.md) · [`minStableDist`](../m/minStableDist.md) · [`reciprocalInverseGaussianDist`](../r/reciprocalInverseGaussianDist.md) · [`reflectedWeibullDist`](../r/reflectedWeibullDist.md) · [`shiftedGammaDist`](shiftedGammaDist.md) · [`shiftedGompertzDist`](shiftedGompertzDist.md)
<!-- END GENERATED -->

Exponential distribution with a threshold: `theta + X` for an exponential `X` of mean `mu`.

## Details

- The mean `mu` of the unshifted law must be positive; the threshold `theta` must be finite.
- The support is `[theta, Infinity)`; the density is `exp(-(x-theta)/mu)/mu`.
- The mean is `mu + theta`; the variance is `mu^2`.

## Examples

### Basic Examples

```ts
shiftedExponentialDist(2, 3).mean; // => 5
shiftedExponentialDist(2, 3).cdf(4); // => 0.3934693402873666
```

## See Also

[`exponentialDist`](../e-f/exponentialDist.md), [`shiftedGammaDist`](../s/shiftedGammaDist.md), [`shiftedWeibullDist`](../s/shiftedWeibullDist.md), and [`truncatedExponentialDist`](../t-v/truncatedExponentialDist.md).
