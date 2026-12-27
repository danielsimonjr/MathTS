# lindleyDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/lifetime-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/lifetime-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
lindleyDist(delta: number): Distribution
```

**See Also:** [`inverseChiSquaredDist`](../h-j/inverseChiSquaredDist.md) · [`maxwellDist`](../m/maxwellDist.md) · [`minStableDist`](../m/minStableDist.md) · [`reciprocalInverseGaussianDist`](../r/reciprocalInverseGaussianDist.md) · [`reflectedWeibullDist`](../r/reflectedWeibullDist.md) · [`shiftedExponentialDist`](../s/shiftedExponentialDist.md) · [`shiftedGammaDist`](../s/shiftedGammaDist.md) · [`shiftedGompertzDist`](../s/shiftedGompertzDist.md)
<!-- END GENERATED -->

Continuous Lindley distribution: a mixture of an exponential law and a gamma(2) law of the same rate.

## Details

- The rate `delta` must be positive.
- The density is `delta^2/(1+delta) (1+x) e^(-delta x)` on `[0, Infinity)`.
- The mean is `(delta+2)/(delta (1+delta))`; `lindleyDist(1).mean` is `1.5`.
- The mode is `(1-delta)/delta` for `delta < 1` and `0` otherwise.

## Examples

### Basic Examples

```ts
lindleyDist(1).mean; // => 1.5
lindleyDist(1).variance; // => 1.75
lindleyDist(1).pdf(1); // => 0.36787944117144233
lindleyDist(1).cdf(1); // => 0.4481808382428365
```

## See Also

[`exponentialDist`](../e-f/exponentialDist.md), [`gammaDist`](../g/gammaDist.md), [`shiftedExponentialDist`](../s/shiftedExponentialDist.md), and [`gompertzMakehamDist`](../g/gompertzMakehamDist.md).
