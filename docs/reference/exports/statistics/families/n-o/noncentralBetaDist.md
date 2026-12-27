# noncentralBetaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/special-function-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/special-function-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
noncentralBetaDist(alpha: number, beta: number, delta: number): Distribution
```

**See Also:** [`landauDist`](../k-l/landauDist.md) · [`marchenkoPasturDist`](../m/marchenkoPasturDist.md) · [`meixnerDist`](../m/meixnerDist.md) · [`pearson3Dist`](../p-q/pearson3Dist.md) · [`relativisticBreitWignerDist`](../r/relativisticBreitWignerDist.md) · [`voigtDist`](../t-v/voigtDist.md)
<!-- END GENERATED -->

Noncentral beta distribution.

## Details

- The shapes `alpha > 0` and `beta > 0`, and the noncentrality `delta >= 0`.
- It is a beta law with the random first shape `alpha + J` for a Poisson `J` with mean `delta/2`.
- `delta = 0` is the beta law.

## Examples

### Basic Examples

```ts
noncentralBetaDist(2, 3, 0).mean; // => 0.4
```

## See Also

[`betaDist`](../a-b/betaDist.md), [`noncentralChiSquaredDist`](../n-o/noncentralChiSquaredDist.md), [`noncentralFDist`](../n-o/noncentralFDist.md), and [`noncentralTDist`](../n-o/noncentralTDist.md).
