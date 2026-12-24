# voigtDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/special-function-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/special-function-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
voigtDist(delta: number, sigma: number): Distribution
```

**See Also:** [`landauDist`](../k-l/landauDist.md) · [`marchenkoPasturDist`](../m/marchenkoPasturDist.md) · [`meixnerDist`](../m/meixnerDist.md) · [`noncentralBetaDist`](../n-o/noncentralBetaDist.md) · [`pearson3Dist`](../p-q/pearson3Dist.md) · [`relativisticBreitWignerDist`](../r/relativisticBreitWignerDist.md)
<!-- END GENERATED -->

Voigt distribution: the law of `X + Y` for a Cauchy `X` and a normal `Y`.

## Details

- `delta > 0` is the Cauchy scale and `sigma > 0` the normal standard deviation.
- No moment exists.

## Examples

### Basic Examples

```ts
voigtDist(1, 1).pdf(0); // => 0.2087092805203678
```

## See Also

[`cauchyDist`](../c-d/cauchyDist.md), [`normalDist`](../n-o/normalDist.md), [`exGaussianDist`](../e-f/exGaussianDist.md), and [`moyalDist`](../m/moyalDist.md).
