# NearestNeighborG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
NearestNeighborG(points: SpatialPointCloud, r: number): number
NearestNeighborG(points: SpatialPointCloud, r: readonly number[]): number[]
```

**See Also:** [`DesignMatrix`](../d-e/DesignMatrix.md) · [`HistogramPointDensity`](../g-k/HistogramPointDensity.md) · [`MeanShift`](MeanShift.md) · [`PairCorrelationG`](../p-r/PairCorrelationG.md) · [`SmoothPointDensity`](../s/SmoothPointDensity.md) · [`SpatialEstimate`](../s/SpatialEstimate.md) · [`SpatialEstimatorFunction`](../s/SpatialEstimatorFunction.md) · [`SpatialJ`](../s/SpatialJ.md)
<!-- END GENERATED -->

Nearest-neighbor G function of a point pattern.

## Details

- `NearestNeighborG(points, r)` estimates the G function — the distribution of the distance from a pattern point to its nearest neighbor — at the radius `r` (a number or a list) without a simulation envelope.
- Under complete spatial randomness `G(r)` approaches `1 - exp(-lambda * v_d * r^d)`.

## Examples

### Basic Examples

```ts
NearestNeighborG(
  [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  1
); // => 0
```

## See Also

[`PairCorrelationG`](../p-r/PairCorrelationG.md) is the pair-level statistic, and [`EmptySpaceF`](../d-e/EmptySpaceF.md) the empty-space one.
