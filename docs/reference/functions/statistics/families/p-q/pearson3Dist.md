# pearson3Dist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/special-function-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/special-function-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
pearson3Dist(skew: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`landauDist`](../k-l/landauDist.md) · [`marchenkoPasturDist`](../m/marchenkoPasturDist.md) · [`meixnerDist`](../m/meixnerDist.md) · [`noncentralBetaDist`](../n-o/noncentralBetaDist.md) · [`relativisticBreitWignerDist`](../r/relativisticBreitWignerDist.md) · [`voigtDist`](../t-v/voigtDist.md)
<!-- END GENERATED -->

Pearson type III distribution: a gamma law moved and scaled.

## Details

- `skew` is the skewness, `loc` the mean and `scale` the standard deviation (positive).
- For `|skew| < 1e-5` the normal law is used.

## Examples

### Basic Examples

```ts
pearson3Dist(2).cdf(0); // => 0.6321205588285583
pearson3Dist(2).mean; // => 0
```

## See Also

[`gammaDist`](../g/gammaDist.md), [`normalDist`](../n-o/normalDist.md), [`pearsonDist`](../p-q/pearsonDist.md), and [`skewNormalDist`](../s/skewNormalDist.md).
