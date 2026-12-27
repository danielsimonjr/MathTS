# logGammaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/heavy-tailed-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/heavy-tailed-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
logGammaDist(alpha: number, beta: number, mu?: number): Distribution
```

**See Also:** [`kappa3Dist`](kappa3Dist.md) · [`leftSkewedLevyDist`](leftSkewedLevyDist.md) · [`levyDist`](levyDist.md) · [`logLaplaceDist`](logLaplaceDist.md) · [`logOfGammaDist`](logOfGammaDist.md) · [`lomaxDist`](lomaxDist.md) · [`mielkeDist`](../m/mielkeDist.md) · [`skewCauchyDist`](../s/skewCauchyDist.md)
<!-- END GENERATED -->

Log-gamma distribution of Wolfram: `mu + exp(G) - 1` for a gamma variable `G`.

## Details

- The shape `alpha > 0`, scale `beta > 0` and lower end `mu` (finite) are required.
- The gamma variable `G` has shape `alpha` and scale `beta`; the support is `[mu, Infinity)`.
- Moments of order `n < 1/beta` exist.
- SciPy `loggamma(c)` is a different law (the logarithm of a gamma variable); see `logOfGammaDist`.

## Examples

### Basic Examples

```ts
logGammaDist(1, 0.25).sf(1); // => 0.0625
logGammaDist(1, 0.25).mean; // => 0.3333333333333333
```

## See Also

[`gammaDist`](../g/gammaDist.md), [`logOfGammaDist`](../k-l/logOfGammaDist.md), [`logNormalDist`](../k-l/logNormalDist.md), and [`expGammaDist`](../e-f/expGammaDist.md).
