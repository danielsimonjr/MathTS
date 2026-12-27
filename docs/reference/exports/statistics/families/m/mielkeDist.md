# mielkeDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/heavy-tailed-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/heavy-tailed-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
mielkeDist(k: number, s: number, scale?: number): Distribution
```

**See Also:** [`kappa3Dist`](../k-l/kappa3Dist.md) · [`leftSkewedLevyDist`](../k-l/leftSkewedLevyDist.md) · [`levyDist`](../k-l/levyDist.md) · [`logGammaDist`](../k-l/logGammaDist.md) · [`logLaplaceDist`](../k-l/logLaplaceDist.md) · [`logOfGammaDist`](../k-l/logOfGammaDist.md) · [`lomaxDist`](../k-l/lomaxDist.md) · [`skewCauchyDist`](../s/skewCauchyDist.md)
<!-- END GENERATED -->

Mielke beta-kappa distribution.

## Details

- The lower-end shape `k > 0`, upper-tail shape `s > 0` and scale must be positive.
- The CDF is `x^k/(1 + x^s)^(k/s)` on `[0, Infinity)`.
- It is the Dagum (Burr type III) law with shapes `p = k/s` and `a = s`.
- Moments of order `n < s` exist.

## Examples

### Basic Examples

```ts
mielkeDist(2, 2).cdf(1); // => 0.5
mielkeDist(2, 2).mean; // => 1.5707963267948961
```

## See Also

[`dagumDist`](../c-d/dagumDist.md), [`burrDist`](../a-b/burrDist.md), [`kappa3Dist`](../k-l/kappa3Dist.md), and [`lomaxDist`](../k-l/lomaxDist.md).
