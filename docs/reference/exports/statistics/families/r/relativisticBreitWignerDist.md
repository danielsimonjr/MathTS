# relativisticBreitWignerDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/special-function-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/special-function-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
relativisticBreitWignerDist(rho: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`landauDist`](../k-l/landauDist.md) · [`marchenkoPasturDist`](../m/marchenkoPasturDist.md) · [`meixnerDist`](../m/meixnerDist.md) · [`noncentralBetaDist`](../n-o/noncentralBetaDist.md) · [`pearson3Dist`](../p-q/pearson3Dist.md) · [`voigtDist`](../t-v/voigtDist.md)
<!-- END GENERATED -->

Relativistic Breit–Wigner distribution of the energy of a resonance.

## Details

- The shape `rho > 0` is the ratio of the mass to the width; `loc` finite and `scale` positive.
- The density is proportional to `1/((x^2 - rho^2)^2 + rho^2)` on `[0, Infinity)`.

## Examples

### Basic Examples

```ts
relativisticBreitWignerDist(36.545).mode; // => 36.545
```

## See Also

[`cauchyDist`](../c-d/cauchyDist.md), [`wignerSemicircleDist`](../w-z/wignerSemicircleDist.md), [`tracyWidomDist`](../t-v/tracyWidomDist.md), and [`marchenkoPasturDist`](../m/marchenkoPasturDist.md).
