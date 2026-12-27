# skewCauchyDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/heavy-tailed-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/heavy-tailed-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
skewCauchyDist(a: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`kappa3Dist`](../k-l/kappa3Dist.md) · [`leftSkewedLevyDist`](../k-l/leftSkewedLevyDist.md) · [`levyDist`](../k-l/levyDist.md) · [`logGammaDist`](../k-l/logGammaDist.md) · [`logLaplaceDist`](../k-l/logLaplaceDist.md) · [`logOfGammaDist`](../k-l/logOfGammaDist.md) · [`lomaxDist`](../k-l/lomaxDist.md) · [`mielkeDist`](../m/mielkeDist.md)
<!-- END GENERATED -->

Skewed Cauchy distribution.

## Details

- The skewness parameter `a` lies in `(-1, 1)`; `loc` finite and `scale` positive.
- The density is `1/(pi (x^2/(1 + a sign(x))^2 + 1))`.
- `a = 0` is the Cauchy law; no moment exists (mean and variance are `NaN`).

## Examples

### Basic Examples

```ts
skewCauchyDist(0.5).cdf(0); // => 0.25
skewCauchyDist(0.5).mean; // => NaN
```

## See Also

[`cauchyDist`](../c-d/cauchyDist.md), [`skewNormalDist`](../s/skewNormalDist.md), [`jonesFaddySkewTDist`](../h-j/jonesFaddySkewTDist.md), and [`halfCauchyDist`](../h-j/halfCauchyDist.md).
