# WilksW

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts)

**Surfaces:** functions export

**Usage**

```ts
WilksW(m1: WilksInput, m2: WilksInput): number
```

**See Also:** [`TakeLargestBy`](../t-v/TakeLargestBy.md) · [`TakeSmallest`](../t-v/TakeSmallest.md) · [`TakeSmallestBy`](../t-v/TakeSmallestBy.md) · [`TimeObject`](../t-v/TimeObject.md) · [`VSmooth`](../t-v/VSmooth.md) · [`VarianceEstimatorFunction`](../t-v/VarianceEstimatorFunction.md) · [`VariogramFunction`](../t-v/VariogramFunction.md) · [`WatershedComponents`](WatershedComponents.md)
<!-- END GENERATED -->

Wilks's `W` measure of multivariate linear dependence between two sample blocks (`WilksW` parity).

## Details

- Computes `W = 1 − det(Σ)/(det(Σ₁₁)·det(Σ₂₂))` from the pooled sample covariance partitioned into the two blocks; values lie in `[0, 1]`.
- Near `0` the datasets are linearly independent, near `1` strongly dependent; for two 1-D vectors it equals `r²`.
- Each input is a numeric vector (treated as `n × 1`) or an `n × p` matrix; a singular block covariance returns 1.

## Examples

### Basic Examples

```ts
WilksW([1, 2, 3, 4, 5], [2, 4, 6, 8, 10]); // => 1
```

## See Also

[`spearman`](../s/spearman.md), [`kendallTau`](../i-l/kendallTau.md), and [`corr`](../../api-bindings/b-s/corr.md) measure pairwise dependence.
