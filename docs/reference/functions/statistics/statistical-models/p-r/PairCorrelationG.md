# PairCorrelationG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
PairCorrelationG(points: SpatialPointCloud, r: number, opts?: PairCorrelationGOptions): number
PairCorrelationG(points: SpatialPointCloud, r: readonly number[], opts?: PairCorrelationGOptions): number[]
```

**See Also:** [`DesignMatrix`](../d-e/DesignMatrix.md) · [`HistogramPointDensity`](../g-k/HistogramPointDensity.md) · [`MeanShift`](../m-o/MeanShift.md) · [`NearestNeighborG`](../m-o/NearestNeighborG.md) · [`SmoothPointDensity`](../s/SmoothPointDensity.md) · [`SpatialEstimate`](../s/SpatialEstimate.md) · [`SpatialEstimatorFunction`](../s/SpatialEstimatorFunction.md) · [`SpatialJ`](../s/SpatialJ.md)
<!-- END GENERATED -->

Pair-correlation function of a point pattern.

## Details

- `PairCorrelationG(points, r, opts?)` estimates the pair-correlation `g(r)`, the normalized density of point pairs at distance `r` (a number or a list; `opts` carries the window and edge-correction settings of `PairCorrelationGOptions`).
- Under complete spatial randomness `g(r)` approaches `1`; above `1` indicates clustering, below `1` inhibition.

## Examples

### Basic Examples

```ts
const r = PairCorrelationG(
  [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  1
);
r < 1; // => true
```

## See Also

[`NearestNeighborG`](../m-o/NearestNeighborG.md) is the nearest-neighbor companion.
