# skewNormalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/skew-normal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/skew-normal.ts)

**Surfaces:** functions export

**Usage**

```ts
skewNormalDist(alpha: f64, loc?: f64, scale?: f64): Distribution
```

<!-- END GENERATED -->

Skew-normal distribution with shape `alpha`.

## Details

- The shape `alpha` and location `loc` must be finite; the scale must be positive.
- The density is `(2/scale) phi(z) Phi(alpha z)` with `z = (x - loc)/scale`.
- `alpha = 0` is the normal law; a negative `alpha` mirrors the law.

## Examples

### Basic Examples

```ts
skewNormalDist(2).cdf(0); // => 0.14758361765043324
skewNormalDist(2).pdf(0); // => 0.3989422804014327
skewNormalDist(2).mean; // => 0.7136496464611085
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`skewCauchyDist`](../s/skewCauchyDist.md), [`jonesFaddySkewTDist`](../h-j/jonesFaddySkewTDist.md), and [`normalInverseGaussianDist`](../n-o/normalInverseGaussianDist.md).
