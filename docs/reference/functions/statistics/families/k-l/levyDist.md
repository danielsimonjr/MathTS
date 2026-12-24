# levyDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/heavy-tailed-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/heavy-tailed-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
levyDist(mu?: number, sigma?: number): Distribution
```

**See Also:** [`kappa3Dist`](kappa3Dist.md) · [`leftSkewedLevyDist`](leftSkewedLevyDist.md) · [`logGammaDist`](logGammaDist.md) · [`logLaplaceDist`](logLaplaceDist.md) · [`logOfGammaDist`](logOfGammaDist.md) · [`lomaxDist`](lomaxDist.md) · [`mielkeDist`](../m/mielkeDist.md) · [`skewCauchyDist`](../s/skewCauchyDist.md)
<!-- END GENERATED -->

Levy distribution: `mu + sigma / Z^2` for a standard normal `Z`.

## Details

- The lower end `mu` must be finite and the scale `sigma` positive.
- The support is `[mu, Infinity)`; both the mean and the variance are infinite.
- The mode is `1/3` (before the location-scale shift).
- It is a stable law with index `1/2`.

## Examples

### Basic Examples

```ts
levyDist().cdf(1); // => 0.31731050786291415
levyDist().mode; // => 0.3333333333333333
levyDist().mean; // => Infinity
```

## See Also

[`cauchyDist`](../c-d/cauchyDist.md), [`stableDist`](../s/stableDist.md), [`normalDist`](../n-o/normalDist.md), and [`leftSkewedLevyDist`](../k-l/leftSkewedLevyDist.md).
