# minStableDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/lifetime-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/lifetime-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
minStableDist(xi: number, mu?: number, sigma?: number): Distribution
```

**See Also:** [`inverseChiSquaredDist`](../h-j/inverseChiSquaredDist.md) · [`lindleyDist`](../k-l/lindleyDist.md) · [`maxwellDist`](maxwellDist.md) · [`reciprocalInverseGaussianDist`](../r/reciprocalInverseGaussianDist.md) · [`reflectedWeibullDist`](../r/reflectedWeibullDist.md) · [`shiftedExponentialDist`](../s/shiftedExponentialDist.md) · [`shiftedGammaDist`](../s/shiftedGammaDist.md) · [`shiftedGompertzDist`](../s/shiftedGompertzDist.md)
<!-- END GENERATED -->

Generalized extreme-value law for minima: `mu - sigma Y` for a standard maximum law `Y` of shape `xi`.

## Details

- The shape `xi` and location `mu` must be finite; the scale `sigma` must be positive.
- The survival function is `exp(-(1 - xi (x-mu)/sigma)^(-1/xi))`.
- It is the minimum counterpart of `gevDist`; `minStableDist(0, mu, sigma)` is the Gumbel law for minima.

## Examples

### Basic Examples

```ts
minStableDist(0).sf(0); // => 0.36787944117144233
```

## See Also

[`gevDist`](../g/gevDist.md), [`gumbelDist`](../g/gumbelDist.md), [`extremeValueDist`](../e-f/extremeValueDist.md), and [`frechetDist`](../e-f/frechetDist.md).
