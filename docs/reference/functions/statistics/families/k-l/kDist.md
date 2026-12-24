# kDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/normal-mixture-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/normal-mixture-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
kDist(nu: number, w: number): Distribution
```

**See Also:** [`normalInverseGaussianDist`](../n-o/normalInverseGaussianDist.md) · [`suzukiDist`](../s/suzukiDist.md) · [`varianceGammaDist`](../t-v/varianceGammaDist.md)
<!-- END GENERATED -->

K distribution: a Rayleigh law whose mean square is gamma-distributed.

## Details

- The shape `nu > 0` and the mean square `w > 0`.
- `w` is the second moment of the law.

## Examples

### Basic Examples

```ts
kDist(2, 3).moment(2); // => 3
kDist(2, 3).mean; // => 1.4428685589321
```

## See Also

[`rayleighDist`](../r/rayleighDist.md), [`gammaDist`](../g/gammaDist.md), [`suzukiDist`](../s/suzukiDist.md), and [`nakagamiDist`](../n-o/nakagamiDist.md).
