# reflectedWeibullDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/lifetime-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/lifetime-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
reflectedWeibullDist(c: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`inverseChiSquaredDist`](../h-j/inverseChiSquaredDist.md) · [`lindleyDist`](../k-l/lindleyDist.md) · [`maxwellDist`](../m/maxwellDist.md) · [`minStableDist`](../m/minStableDist.md) · [`reciprocalInverseGaussianDist`](reciprocalInverseGaussianDist.md) · [`shiftedExponentialDist`](../s/shiftedExponentialDist.md) · [`shiftedGammaDist`](../s/shiftedGammaDist.md) · [`shiftedGompertzDist`](../s/shiftedGompertzDist.md)
<!-- END GENERATED -->

Weibull (maximum) distribution: the law of `-X` for a Weibull variable `X` of shape `c`.

## Details

- The shape `c` must be positive, `loc` finite, and `scale` positive.
- The support is `(-Infinity, loc]`; the CDF is `exp(-((loc-x)/scale)^c)`.
- It is the maximum-type counterpart to `weibullDist` (the minimum type).

## Examples

### Basic Examples

```ts
reflectedWeibullDist(2).cdf(-1); // => 0.36787944117144233
```

## See Also

[`weibullDist`](../w-z/weibullDist.md), [`frechetDist`](../e-f/frechetDist.md), [`gumbelDist`](../g/gumbelDist.md), and [`extremeValueDist`](../e-f/extremeValueDist.md).
