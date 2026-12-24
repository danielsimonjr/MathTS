# meixnerDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/special-function-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/special-function-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
meixnerDist(a: number, b: number, m: number, d: number): Distribution
```

**See Also:** [`landauDist`](../k-l/landauDist.md) · [`marchenkoPasturDist`](marchenkoPasturDist.md) · [`noncentralBetaDist`](../n-o/noncentralBetaDist.md) · [`pearson3Dist`](../p-q/pearson3Dist.md) · [`relativisticBreitWignerDist`](../r/relativisticBreitWignerDist.md) · [`voigtDist`](../t-v/voigtDist.md)
<!-- END GENERATED -->

Meixner distribution.

## Details

- The scale `a > 0`, asymmetry `b` in `(-pi, pi)`, location `m`, and shape `d > 0`.
- The density is proportional to `exp(b (x - m)/a) |Gamma(d + i (x - m)/a)|^2`.
- `meixnerDist(a, 0, m, 0.5)` is the hyperbolic secant law.

## Examples

### Basic Examples

```ts
meixnerDist(1, 0, 0, 0.5).pdf(0); // => 1
meixnerDist(1, 0, 0, 0.5).mean; // => 0
```

## See Also

[`hyperbolicSecantDist`](../h-j/hyperbolicSecantDist.md), [`generalizedHyperbolicDist`](../g/generalizedHyperbolicDist.md), [`normalInverseGaussianDist`](../n-o/normalInverseGaussianDist.md), and [`varianceGammaDist`](../t-v/varianceGammaDist.md).
