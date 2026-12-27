# hyperbolicDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/bessel-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/bessel-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
hyperbolicDist(alpha: number, beta: number, delta: number, mu?: number, lambda?: number): Distribution
```

**See Also:** [`davisDist`](../c-d/davisDist.md) · [`generalizedHyperbolicDist`](../g/generalizedHyperbolicDist.md) · [`generalizedInverseGaussianDist`](../g/generalizedInverseGaussianDist.md)
<!-- END GENERATED -->

Hyperbolic distribution.

## Details

- The tail decay `alpha > 0`, asymmetry `beta` with `|beta| < alpha`, and scale `delta > 0`.
- The log density is `-alpha sqrt(delta^2 + (x - mu)^2) + beta (x - mu)` up to a constant.
- The default order `lambda = 1` is the hyperbolic law.

## Examples

### Basic Examples

```ts
hyperbolicDist(2, 0, 1).cdf(0); // => 0.5
hyperbolicDist(2, 0, 1).mean; // => 0
```

## See Also

[`generalizedHyperbolicDist`](../g/generalizedHyperbolicDist.md), [`normalInverseGaussianDist`](../n-o/normalInverseGaussianDist.md), [`varianceGammaDist`](../t-v/varianceGammaDist.md), and [`normalDist`](../n-o/normalDist.md).
