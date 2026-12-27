# SpatialEstimate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
SpatialEstimate(points: SpatialPointCloud, values: SmoothNumericSeq, query: number | readonly number[] | readonly (readonly number[])[], opts?: SpatialEstimateOptions): number | number[]
```

**See Also:** [`DesignMatrix`](../d-e/DesignMatrix.md) · [`HistogramPointDensity`](../g-k/HistogramPointDensity.md) · [`MeanShift`](../m-o/MeanShift.md) · [`NearestNeighborG`](../m-o/NearestNeighborG.md) · [`PairCorrelationG`](../p-r/PairCorrelationG.md) · [`SmoothPointDensity`](SmoothPointDensity.md) · [`SpatialEstimatorFunction`](SpatialEstimatorFunction.md) · [`SpatialJ`](SpatialJ.md)
<!-- END GENERATED -->

Spatial prediction (kriging-like) at query points.

## Details

- `SpatialEstimate(points, values, query, opts?)` interpolates the observations of the point cloud over the variogram model of `opts` (type, nugget, `range` and the trend) at each query point (a coordinate, or a list of coordinates for a vector result).

## Examples

### Basic Examples

```ts
const r = SpatialEstimate(
  [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  [1, 2, 3],
  [1.5, 0]
);
Math.round(r * 1e12) / 1e12; // => 2.443409441985
```

## See Also

[`SpatialEstimatorFunction`](SpatialEstimatorFunction.md) reuses one fitted model for many queries.
