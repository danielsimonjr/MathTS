# shiftedGammaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/lifetime-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/lifetime-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
shiftedGammaDist(a?: number, b?: number, theta?: number): Distribution
```

**See Also:** [`inverseChiSquaredDist`](../h-j/inverseChiSquaredDist.md) · [`lindleyDist`](../k-l/lindleyDist.md) · [`maxwellDist`](../m/maxwellDist.md) · [`minStableDist`](../m/minStableDist.md) · [`reciprocalInverseGaussianDist`](../r/reciprocalInverseGaussianDist.md) · [`reflectedWeibullDist`](../r/reflectedWeibullDist.md) · [`shiftedExponentialDist`](shiftedExponentialDist.md) · [`shiftedGompertzDist`](shiftedGompertzDist.md)
<!-- END GENERATED -->

Gamma distribution with a threshold: `theta + X` for a gamma `X` of shape `a` and scale `b`.

## Details

- The shape `a` and scale `b` must be positive; the threshold `theta` must be finite.
- The support is `[theta, Infinity)`.
- The mean is `a*b + theta` and the variance is `a b^2`.
- The parameter order follows MATLAB `ShiftedGammaDistribution`.

## Examples

### Basic Examples

```ts
shiftedGammaDist(2, 3, 1).mean; // => 7
shiftedGammaDist(2, 3, 1).variance; // => 18
```

## See Also

[`gammaDist`](../g/gammaDist.md), [`shiftedExponentialDist`](../s/shiftedExponentialDist.md), [`shiftedWeibullDist`](../s/shiftedWeibullDist.md), and [`truncatedDist`](../t-v/truncatedDist.md).
