# SmoothPointDensity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
SmoothPointDensity(points: SpatialPointCloud, bandwidth?: number): SmoothPointDensityResult
```

**See Also:** [`DesignMatrix`](../d-e/DesignMatrix.md) · [`HistogramPointDensity`](../g-k/HistogramPointDensity.md) · [`MeanShift`](../m-o/MeanShift.md) · [`NearestNeighborG`](../m-o/NearestNeighborG.md) · [`PairCorrelationG`](../p-r/PairCorrelationG.md) · [`SpatialEstimate`](SpatialEstimate.md) · [`SpatialEstimatorFunction`](SpatialEstimatorFunction.md) · [`SpatialJ`](SpatialJ.md)
<!-- END GENERATED -->

Kernel-smoothed point density of a cloud.

## Details

- `SmoothPointDensity(points, bandwidth?)` fits the isotropic Gaussian kernel of `bandwidth` (a rule-of-thumb default; `Infinity` returns the exact Gaussian-mixture of the unit points) and returns `{ bandwidth, dimension }` plus the evaluation readers of the fitted density.

## Examples

### Basic Examples

```ts
const r = SmoothPointDensity([
  [0, 0],
  [1, 1],
  [2, 2],
]);
[r.dimension, Math.round(r.bandwidth * 1e12) / 1e12]; // => [2, 0.832683177656]
```

## See Also

[`HistogramPointDensity`](../g-k/HistogramPointDensity.md) bins instead of smoothing.
