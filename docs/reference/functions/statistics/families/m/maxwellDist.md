# maxwellDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/lifetime-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/lifetime-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
maxwellDist(sigma?: number): Distribution
```

**See Also:** [`inverseChiSquaredDist`](../h-j/inverseChiSquaredDist.md) · [`lindleyDist`](../k-l/lindleyDist.md) · [`minStableDist`](minStableDist.md) · [`reciprocalInverseGaussianDist`](../r/reciprocalInverseGaussianDist.md) · [`reflectedWeibullDist`](../r/reflectedWeibullDist.md) · [`shiftedExponentialDist`](../s/shiftedExponentialDist.md) · [`shiftedGammaDist`](../s/shiftedGammaDist.md) · [`shiftedGompertzDist`](../s/shiftedGompertzDist.md)
<!-- END GENERATED -->

Continuous Maxwell (Maxwell–Boltzmann) distribution: the length of a 3-D isotropic normal vector.

## Details

- The scale `sigma` must be positive; the standard deviation of each Cartesian component is `sigma`.
- The density is `sqrt(2/pi) x^2/sigma^3 exp(-x^2/(2 sigma^2))` on `[0, Infinity)`.
- The mean is `2 sigma sqrt(2/pi)` and the variance is `(3 pi - 8)/pi sigma^2`; the mode is `sqrt(2) sigma`.
- `maxwellDist(sigma)` is the square root of `gammaDist(3/2, { scale: 2 sigma^2 })`.

## Examples

### Basic Examples

```ts
maxwellDist(2).mean; // => 3.1915382432114616
maxwellDist(2).variance; // => 1.814083642118698
maxwellDist(2).pdf(2); // => 0.24197072451914334
maxwellDist(2).cdf(2); // => 0.19874804309879915
```

### Scope

```ts
maxwellDist(2).mode; // => 2.8284271247461903
```

## See Also

[`chiDist`](../c-d/chiDist.md), [`rayleighDist`](../r/rayleighDist.md), [`normalDist`](../n-o/normalDist.md), and [`hoytDist`](../h-j/hoytDist.md).
