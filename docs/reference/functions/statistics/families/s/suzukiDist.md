# suzukiDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/normal-mixture-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/normal-mixture-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
suzukiDist(mu: number, nu: number): Distribution
```

**See Also:** [`kDist`](../k-l/kDist.md) · [`normalInverseGaussianDist`](../n-o/normalInverseGaussianDist.md) · [`varianceGammaDist`](../t-v/varianceGammaDist.md)
<!-- END GENERATED -->

Suzuki distribution: a Rayleigh law whose scale is lognormal.

## Details

- `mu` is the mean of the logarithm of the Rayleigh scale and `nu > 0` its standard deviation.

## Examples

### Basic Examples

```ts
suzukiDist(0, 0.5).mean; // => 1.4201909759058433
```

## See Also

[`rayleighDist`](../r/rayleighDist.md), [`logNormalDist`](../k-l/logNormalDist.md), [`kDist`](../k-l/kDist.md), and [`nakagamiDist`](../n-o/nakagamiDist.md).
