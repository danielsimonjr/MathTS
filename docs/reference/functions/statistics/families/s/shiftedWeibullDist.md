# shiftedWeibullDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/lifetime-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/lifetime-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
shiftedWeibullDist(a?: number, b?: number, theta?: number): Distribution
```

**See Also:** [`inverseChiSquaredDist`](../h-j/inverseChiSquaredDist.md) · [`lindleyDist`](../k-l/lindleyDist.md) · [`maxwellDist`](../m/maxwellDist.md) · [`minStableDist`](../m/minStableDist.md) · [`reciprocalInverseGaussianDist`](../r/reciprocalInverseGaussianDist.md) · [`reflectedWeibullDist`](../r/reflectedWeibullDist.md) · [`shiftedExponentialDist`](shiftedExponentialDist.md) · [`shiftedGammaDist`](shiftedGammaDist.md)
<!-- END GENERATED -->

Three-parameter Weibull distribution: `theta + X` for a Weibull `X` of scale `a` and shape `b`.

## Details

- The scale `a` and shape `b` must be positive; the threshold `theta` must be finite.
- The support is `[theta, Infinity)`; the CDF is `1 - exp(-((x-theta)/a)^b)`.
- The parameter order is scale then shape, matching MATLAB `ShiftedWeibullDistribution`.

## Examples

### Basic Examples

```ts
shiftedWeibullDist(2, 1, 1).cdf(3); // => 0.6321205588285577
```

## See Also

[`weibullDist`](../w-z/weibullDist.md), [`shiftedExponentialDist`](../s/shiftedExponentialDist.md), [`shiftedGammaDist`](../s/shiftedGammaDist.md), and [`truncatedWeibullDist`](../t-v/truncatedWeibullDist.md).
