# landauDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/special-function-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/special-function-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
landauDist(mu?: number, sigma?: number): Distribution
```

**See Also:** [`marchenkoPasturDist`](../m/marchenkoPasturDist.md) · [`meixnerDist`](../m/meixnerDist.md) · [`noncentralBetaDist`](../n-o/noncentralBetaDist.md) · [`pearson3Dist`](../p-q/pearson3Dist.md) · [`relativisticBreitWignerDist`](../r/relativisticBreitWignerDist.md) · [`voigtDist`](../t-v/voigtDist.md)
<!-- END GENERATED -->

Landau distribution: the stable law with `alpha = 1` and `beta = 1`.

## Details

- `mu` is the location and `sigma` the scale (positive).
- The mean and the variance do not exist.

## Examples

### Basic Examples

```ts
landauDist().pdf(0); // => 0.2622401263753517
landauDist().mean; // => Infinity
```

## See Also

[`stableDist`](../s/stableDist.md), [`cauchyDist`](../c-d/cauchyDist.md), [`levyDist`](../k-l/levyDist.md), and [`moyalDist`](../m/moyalDist.md).
