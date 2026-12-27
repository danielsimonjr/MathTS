# logOfGammaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/heavy-tailed-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/heavy-tailed-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
logOfGammaDist(c: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`kappa3Dist`](kappa3Dist.md) · [`leftSkewedLevyDist`](leftSkewedLevyDist.md) · [`levyDist`](levyDist.md) · [`logGammaDist`](logGammaDist.md) · [`logLaplaceDist`](logLaplaceDist.md) · [`lomaxDist`](lomaxDist.md) · [`mielkeDist`](../m/mielkeDist.md) · [`skewCauchyDist`](../s/skewCauchyDist.md)
<!-- END GENERATED -->

Law of the logarithm of a gamma variable (SciPy `loggamma`).

## Details

- The shape `c > 0` of the gamma variable must be positive; `loc` finite and `scale` positive.
- The density is `exp(c x - e^x)/Gamma(c)` on the real line, skewed to the left.
- The mean is the digamma value `psi(c)`.

## Examples

### Basic Examples

```ts
logOfGammaDist(1).sf(0); // => 0.36787944117144156
logOfGammaDist(1).mean; // => -0.5772156649015332
```

## See Also

[`gammaDist`](../g/gammaDist.md), [`logGammaDist`](../k-l/logGammaDist.md), [`gumbelDist`](../g/gumbelDist.md), and [`expGammaDist`](../e-f/expGammaDist.md).
