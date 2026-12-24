# marchenkoPasturDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/special-function-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/special-function-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
marchenkoPasturDist(lambda: number, sigma?: number): Distribution
```

**See Also:** [`landauDist`](../k-l/landauDist.md) · [`meixnerDist`](meixnerDist.md) · [`noncentralBetaDist`](../n-o/noncentralBetaDist.md) · [`pearson3Dist`](../p-q/pearson3Dist.md) · [`relativisticBreitWignerDist`](../r/relativisticBreitWignerDist.md) · [`voigtDist`](../t-v/voigtDist.md)
<!-- END GENERATED -->

Marchenko–Pastur distribution: the limit eigenvalue law of a sample covariance matrix.

## Details

- `lambda > 0` is the ratio `p/n`; `sigma > 0` the standard deviation of the entries.
- For `lambda > 1` the law has the mass `1 - 1/lambda` at 0; `cdf(0)` is that mass.

## Examples

### Basic Examples

```ts
marchenkoPasturDist(4).cdf(0); // => 0.75
marchenkoPasturDist(4).mean; // => 1
```

## See Also

[`wignerSemicircleDist`](../w-z/wignerSemicircleDist.md), [`tracyWidomDist`](../t-v/tracyWidomDist.md), [`wishartDist`](../w-z/wishartDist.md), and [`inverseWishartDist`](../h-j/inverseWishartDist.md).
