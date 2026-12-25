# MeanShift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
MeanShift(data: SpatialPointCloud, radius: number, opts?: MeanShiftOptions): MeanShiftResult
```

**See Also:** [`DesignMatrix`](../d-e/DesignMatrix.md) · [`HistogramPointDensity`](../g-k/HistogramPointDensity.md) · [`NearestNeighborG`](NearestNeighborG.md) · [`PairCorrelationG`](../p-r/PairCorrelationG.md) · [`SmoothPointDensity`](../s/SmoothPointDensity.md) · [`SpatialEstimate`](../s/SpatialEstimate.md) · [`SpatialEstimatorFunction`](../s/SpatialEstimatorFunction.md) · [`SpatialJ`](../s/SpatialJ.md)
<!-- END GENERATED -->

Mean-shift clustering of a point cloud.

## Details

- `MeanShift(data, radius, opts?)` shifts every point of the cloud into the nearest density mode of the kernel with bandwidth `radius`, returning `{ shifted, modes, labels }`: the shifted positions, the distinct modes (unique after `opts.tolerance`), the per-point mode label, and the `converged` flag when `opts.maxIter` allowed all points to settle.

## Examples

### Basic Examples

```ts
const r = MeanShift(
  [
    [0, 0],
    [0, 1],
    [5, 5],
  ],
  2
);
[r.modes.length, r.labels]; // => [2, [0, 0, 1]]
```

## See Also

[`kmeans`](../g-k/kmeans.md) fixes the cluster count instead of the bandwidth.
