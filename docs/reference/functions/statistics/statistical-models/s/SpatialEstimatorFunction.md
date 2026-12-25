# SpatialEstimatorFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
SpatialEstimatorFunction(points: SpatialPointCloud, values: SmoothNumericSeq, opts?: SpatialEstimateOptions): SpatialEstimatorObject
```

**See Also:** [`DesignMatrix`](../d-e/DesignMatrix.md) · [`HistogramPointDensity`](../g-k/HistogramPointDensity.md) · [`MeanShift`](../m-o/MeanShift.md) · [`NearestNeighborG`](../m-o/NearestNeighborG.md) · [`PairCorrelationG`](../p-r/PairCorrelationG.md) · [`SmoothPointDensity`](SmoothPointDensity.md) · [`SpatialEstimate`](SpatialEstimate.md) · [`SpatialJ`](SpatialJ.md)
<!-- END GENERATED -->

Fitted spatial predictor over one model.

## Details

- `SpatialEstimatorFunction(points, values, opts?)` fits the kriging model once and returns the frozen `SpatialEstimatorObject` with `evaluate(query)` (the prediction), `variance(query)` (the kriging variance), the fitted `variogram`, plus the `sill`, `range`, `noiseLevel` and `trend` of the model.

## Examples

### Basic Examples

```ts
const f = SpatialEstimatorFunction(
  [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  [1, 2, 3]
);
Object.keys(f).length; // => 7
```

## See Also

[`SpatialEstimate`](SpatialEstimate.md) is the one-shot form of the same prediction.
