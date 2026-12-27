# shiftedGompertzDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/lifetime-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/lifetime-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
shiftedGompertzDist(lambda: number, xi: number): Distribution
```

**See Also:** [`inverseChiSquaredDist`](../h-j/inverseChiSquaredDist.md) · [`lindleyDist`](../k-l/lindleyDist.md) · [`maxwellDist`](../m/maxwellDist.md) · [`minStableDist`](../m/minStableDist.md) · [`reciprocalInverseGaussianDist`](../r/reciprocalInverseGaussianDist.md) · [`reflectedWeibullDist`](../r/reflectedWeibullDist.md) · [`shiftedExponentialDist`](shiftedExponentialDist.md) · [`shiftedGammaDist`](shiftedGammaDist.md)
<!-- END GENERATED -->

Shifted Gompertz distribution: the larger of an exponential variable and a Gumbel variable.

## Details

- The rate `lambda` and shape `xi` must both be positive.
- The CDF is `(1 - e^(-lambda x)) exp(-xi e^(-lambda x))` on `[0, Infinity)`.
- The mode is `0` for `xi <= 0.5` and otherwise a positive closed form.

## Examples

### Basic Examples

```ts
shiftedGompertzDist(1, 1).cdf(Math.LN2); // => 0.3032653298563167
```

## See Also

[`exponentialDist`](../e-f/exponentialDist.md), [`gumbelDist`](../g/gumbelDist.md), [`gompertzMakehamDist`](../g/gompertzMakehamDist.md), and [`lindleyDist`](../k-l/lindleyDist.md).
