# logLaplaceDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/heavy-tailed-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/heavy-tailed-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
logLaplaceDist(c: number, scale?: number): Distribution
```

**See Also:** [`kappa3Dist`](kappa3Dist.md) · [`leftSkewedLevyDist`](leftSkewedLevyDist.md) · [`levyDist`](levyDist.md) · [`logGammaDist`](logGammaDist.md) · [`logOfGammaDist`](logOfGammaDist.md) · [`lomaxDist`](lomaxDist.md) · [`mielkeDist`](../m/mielkeDist.md) · [`skewCauchyDist`](../s/skewCauchyDist.md)
<!-- END GENERATED -->

Log-Laplace distribution: `scale * exp(L)` for a Laplace variable `L` of rate `c`.

## Details

- The shape `c > 0` and scale must be positive; the scale is the median.
- The density is `c/2 x^(c-1)` below 1 and `c/2 x^(-c-1)` above 1 (for scale 1).
- Moments of order `n < c` exist.

## Examples

### Basic Examples

```ts
logLaplaceDist(2).cdf(1); // => 0.5
logLaplaceDist(2).mean; // => 1.3333333333333333
```

## See Also

[`laplaceDist`](../k-l/laplaceDist.md), [`logNormalDist`](../k-l/logNormalDist.md), [`logLogisticDist`](../k-l/logLogisticDist.md), and [`asymmetricLaplaceDist`](../a-b/asymmetricLaplaceDist.md).
