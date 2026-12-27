# normalInverseGaussianDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/normal-mixture-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/normal-mixture-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
normalInverseGaussianDist(a: number, b: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`kDist`](../k-l/kDist.md) · [`suzukiDist`](../s/suzukiDist.md) · [`varianceGammaDist`](../t-v/varianceGammaDist.md)
<!-- END GENERATED -->

Normal inverse Gaussian distribution.

## Details

- The tail heaviness `a > 0` and asymmetry `b` with `|b| < a`.
- It is a normal law with the random mean `b V` and variance `V` for an inverse Gaussian `V`.

## Examples

### Basic Examples

```ts
normalInverseGaussianDist(2, 0).cdf(0); // => 0.5
normalInverseGaussianDist(2, 0).mean; // => 0
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`invGaussDist`](../h-j/invGaussDist.md), [`varianceGammaDist`](../t-v/varianceGammaDist.md), and [`generalizedHyperbolicDist`](../g/generalizedHyperbolicDist.md).
