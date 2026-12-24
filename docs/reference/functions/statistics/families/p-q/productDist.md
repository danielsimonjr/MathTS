# productDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/joint-families/composed-vectors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/joint-families/composed-vectors.ts)

**Surfaces:** functions export

**Usage**

```ts
productDist(...factors: ProductFactor[]): JointDistribution
```

**See Also:** [`logMultinormalDist`](../k-l/logMultinormalDist.md) · [`marginalDist`](../m/marginalDist.md) · [`normalInverseGammaDist`](../n-o/normalInverseGammaDist.md) · [`uniformDirectionDist`](../t-v/uniformDirectionDist.md) · [`vonMisesFisherDist`](../t-v/vonMisesFisherDist.md)
<!-- END GENERATED -->

Joint distribution of independent components.

## Details

- Each factor is a law, or `[dist, n]` for `n` independent copies; all continuous or all discrete.

## Examples

### Basic Examples

```ts
productDist([normalDist(0, 1), 2]).pdf([0, 0]); // => 0.15915494309189537
productDist([normalDist(0, 1), 2]).mean; // => [0, 0]
```

## See Also

[`multivariateNormal`](../m/multivariateNormal.md), [`logMultinormalDist`](../k-l/logMultinormalDist.md), [`marginalDist`](../m/marginalDist.md), and [`binormalDist`](../a-b/binormalDist.md).
