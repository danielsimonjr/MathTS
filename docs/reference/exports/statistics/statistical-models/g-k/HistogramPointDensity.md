# HistogramPointDensity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
HistogramPointDensity(points: SpatialPointCloud, bins?: number | readonly number[]): HistogramPointDensityResult
```

**See Also:** [`DesignMatrix`](../d-e/DesignMatrix.md) · [`MeanShift`](../m-o/MeanShift.md) · [`NearestNeighborG`](../m-o/NearestNeighborG.md) · [`PairCorrelationG`](../p-r/PairCorrelationG.md) · [`SmoothPointDensity`](../s/SmoothPointDensity.md) · [`SpatialEstimate`](../s/SpatialEstimate.md) · [`SpatialEstimatorFunction`](../s/SpatialEstimatorFunction.md) · [`SpatialJ`](../s/SpatialJ.md)
<!-- END GENERATED -->

Histogram point density of a cloud.

## Details

- `HistogramPointDensity(points, bins?)` bins the point cloud into `bins` (a count per axis or a per-axis edge list; default 10) and returns `{ counts, density, edges, shape, cellVolume }`: the per-cell counts (density normalized by the cell volume), the bin edges per axis, the grid shape and the per-cell hyper-volume.

## Examples

### Basic Examples

```ts
const r = HistogramPointDensity(
  [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  2
);
[r.counts, r.shape]; // => [[1, 0, 0, 2], [2, 2]]
```

## See Also

[`SmoothPointDensity`](../s/SmoothPointDensity.md) replaces the histogram bins with a kernel.
