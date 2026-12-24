# generalizedHyperbolicDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/bessel-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/bessel-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
generalizedHyperbolicDist(p: number, a: number, b: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`davisDist`](../c-d/davisDist.md) · [`generalizedInverseGaussianDist`](generalizedInverseGaussianDist.md) · [`hyperbolicDist`](../h-j/hyperbolicDist.md)
<!-- END GENERATED -->

Generalized hyperbolic distribution.

## Details

- The order `p` is real, the tail decay `a > 0`, and the skewness `b` with `|b| < a` (`|b| <= a` for `p < 0`).
- It is the law of `b W + sqrt(W) Z` for a standard normal `Z` and an independent generalized inverse Gaussian `W`.
- `p = 1` is the hyperbolic law and `p = -1/2` the normal-inverse Gaussian law.

## Examples

### Basic Examples

```ts
generalizedHyperbolicDist(1, 2, 0).cdf(0); // => 0.5
generalizedHyperbolicDist(1, 2, 0).mean; // => 0
```

## See Also

[`hyperbolicDist`](../h-j/hyperbolicDist.md), [`normalInverseGaussianDist`](../n-o/normalInverseGaussianDist.md), [`generalizedInverseGaussianDist`](../g/generalizedInverseGaussianDist.md), and [`varianceGammaDist`](../t-v/varianceGammaDist.md).
