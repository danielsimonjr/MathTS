# leftSkewedLevyDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/heavy-tailed-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/heavy-tailed-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
leftSkewedLevyDist(mu?: number, sigma?: number): Distribution
```

**See Also:** [`kappa3Dist`](kappa3Dist.md) · [`levyDist`](levyDist.md) · [`logGammaDist`](logGammaDist.md) · [`logLaplaceDist`](logLaplaceDist.md) · [`logOfGammaDist`](logOfGammaDist.md) · [`lomaxDist`](lomaxDist.md) · [`mielkeDist`](../m/mielkeDist.md) · [`skewCauchyDist`](../s/skewCauchyDist.md)
<!-- END GENERATED -->

Left-skewed Levy distribution: `mu - sigma / Z^2` for a standard normal `Z`.

## Details

- The upper end `mu` must be finite and the scale `sigma` positive.
- The support is `(-Infinity, mu]`; both the mean and the variance are infinite.
- It is the reflection of `levyDist`.

## Examples

### Basic Examples

```ts
leftSkewedLevyDist().sf(-1); // => 0.31731050786291415
```

## See Also

[`levyDist`](../k-l/levyDist.md), [`stableDist`](../s/stableDist.md), [`cauchyDist`](../c-d/cauchyDist.md), and [`skewCauchyDist`](../s/skewCauchyDist.md).
