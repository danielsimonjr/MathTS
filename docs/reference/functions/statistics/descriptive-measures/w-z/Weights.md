# Weights

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts)

**Surfaces:** functions export

**Usage**

```ts
Weights(values: DescriptiveVector): WeightsSpec
```

**See Also:** [`TakeLargestBy`](../t-v/TakeLargestBy.md) · [`TakeSmallest`](../t-v/TakeSmallest.md) · [`TakeSmallestBy`](../t-v/TakeSmallestBy.md) · [`TimeObject`](../t-v/TimeObject.md) · [`VSmooth`](../t-v/VSmooth.md) · [`VarianceEstimatorFunction`](../t-v/VarianceEstimatorFunction.md) · [`VariogramFunction`](../t-v/VariogramFunction.md) · [`WatershedComponents`](WatershedComponents.md)
<!-- END GENERATED -->

A validated observation-weights descriptor (`Weights` parity).

## Details

- Returns `{ kind, weights, normalized, total, effectiveSampleSize }`; `normalized` sums to 1 and `effectiveSampleSize` is Kish's `(Σw)²/Σw²`.
- The weights must be finite, non-negative, non-empty, and sum positive; violations throw.

## Examples

### Basic Examples

```ts
const w = Weights([1, 2, 3]);
w.normalized; // => [0.16666666666666666, 0.3333333333333333, 0.5]
w.effectiveSampleSize; // => 2.5714285714285716
```

## See Also

[`grpstats`](../d-h/grpstats.md) and [`rmse`](../p-r/rmse.md) take plain weight vectors.
