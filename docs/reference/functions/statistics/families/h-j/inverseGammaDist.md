# inverseGammaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/lifetime-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/lifetime-families.ts)

**Surfaces:** functions export

**Usage**

```ts
inverseGammaDist(alpha: number, beta?: number): Distribution
```

**See Also:** [`birnbaumSaundersDist`](../a-b/birnbaumSaundersDist.md) · [`burrDist`](../a-b/burrDist.md) · [`erlangDist`](../e-f/erlangDist.md) · [`gompertzMakehamDist`](../g/gompertzMakehamDist.md)
<!-- END GENERATED -->

Inverse gamma distribution: the law of `1/X` for a gamma variate `X`.

## Details

- The shape `alpha` and scale `beta` must be positive.
- The mean is `beta/(alpha-1)` for `alpha > 1`; the variance is finite only for `alpha > 2`.

## Examples

### Basic Examples

```ts
inverseGammaDist(3, 2).mean; // => 1
inverseGammaDist(3, 2).variance; // => 1
```

## See Also

[`gammaDist`](../g/gammaDist.md), [`inverseChiSquaredDist`](../h-j/inverseChiSquaredDist.md), [`inverseGaussianDist`](../h-j/invGaussDist.md), and [`inverseWishartDist`](../h-j/inverseWishartDist.md).
