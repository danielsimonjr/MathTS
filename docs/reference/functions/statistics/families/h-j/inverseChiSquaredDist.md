# inverseChiSquaredDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/lifetime-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/lifetime-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
inverseChiSquaredDist(nu: number, xi?: number): Distribution
```

**See Also:** [`lindleyDist`](../k-l/lindleyDist.md) · [`maxwellDist`](../m/maxwellDist.md) · [`minStableDist`](../m/minStableDist.md) · [`reciprocalInverseGaussianDist`](../r/reciprocalInverseGaussianDist.md) · [`reflectedWeibullDist`](../r/reflectedWeibullDist.md) · [`shiftedExponentialDist`](../s/shiftedExponentialDist.md) · [`shiftedGammaDist`](../s/shiftedGammaDist.md) · [`shiftedGompertzDist`](../s/shiftedGompertzDist.md)
<!-- END GENERATED -->

Inverse chi-squared distribution: the law of `1/Y` for a chi-squared `Y` with `nu` degrees of freedom.

## Details

- The degrees of freedom `nu` and scale `xi` must be positive; `xi` defaults to `1/nu`.
- With `xi = 1/nu`, the mean is `1/(nu-2)` for `nu > 2` and the variance is `2/((nu-2)^2 (nu-4))` for `nu > 4`.
- It is the special case `inverseGammaDist(nu/2, (nu xi)/2)`.

## Examples

### Basic Examples

```ts
inverseChiSquaredDist(6).mean; // => 0.25
inverseChiSquaredDist(6).variance; // => 0.0625
inverseChiSquaredDist(6).pdf(1); // => 0.037908166232039554
```

## See Also

[`chiSquaredDist`](../c-d/chiSquaredDist.md), [`inverseGammaDist`](../h-j/inverseGammaDist.md), [`inverseGaussianDist`](../h-j/invGaussDist.md), and [`chiDist`](../c-d/chiDist.md).
