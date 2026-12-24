# kappa3Dist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/heavy-tailed-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/heavy-tailed-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
kappa3Dist(a: number, scale?: number): Distribution
```

**See Also:** [`leftSkewedLevyDist`](leftSkewedLevyDist.md) · [`levyDist`](levyDist.md) · [`logGammaDist`](logGammaDist.md) · [`logLaplaceDist`](logLaplaceDist.md) · [`logOfGammaDist`](logOfGammaDist.md) · [`lomaxDist`](lomaxDist.md) · [`mielkeDist`](../m/mielkeDist.md) · [`skewCauchyDist`](../s/skewCauchyDist.md)
<!-- END GENERATED -->

Three-parameter kappa distribution.

## Details

- The shape `a > 0` and scale must be positive.
- The CDF is `x/(a + x^a)^(1/a)` on `[0, Infinity)`.
- Moments of order `n < a` exist; the mode is `0`.

## Examples

### Basic Examples

```ts
kappa3Dist(1).cdf(1); // => 0.5
```

## See Also

[`kappa4Dist`](../k-l/kappa4Dist.md), [`mielkeDist`](../m/mielkeDist.md), [`generalizedParetoDist`](../g/generalizedParetoDist.md), and [`burrDist`](../a-b/burrDist.md).
