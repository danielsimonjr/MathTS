# SpatialJ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
SpatialJ(points: SpatialPointCloud, r: number, opts?: SpatialJOptions): number
SpatialJ(points: SpatialPointCloud, r: readonly number[], opts?: SpatialJOptions): number[]
```

**See Also:** [`DesignMatrix`](../d-e/DesignMatrix.md) · [`HistogramPointDensity`](../g-k/HistogramPointDensity.md) · [`MeanShift`](../m-o/MeanShift.md) · [`NearestNeighborG`](../m-o/NearestNeighborG.md) · [`PairCorrelationG`](../p-r/PairCorrelationG.md) · [`SmoothPointDensity`](SmoothPointDensity.md) · [`SpatialEstimate`](SpatialEstimate.md) · [`SpatialEstimatorFunction`](SpatialEstimatorFunction.md)
<!-- END GENERATED -->

J function of a point pattern (Besag's J).

## Details

- `SpatialJ(points, r, opts?)` computes Besag's `J(r) = (1 - G(r)) / (1 - F(r))` over the nearest-neighbor and empty-space distributions (`opts` follows `SpatialJOptions`); `J > 1` means inhibition, `J < 1` clustering, and complete randomness gives `1`.

## Examples

### Basic Examples

```ts
Math.round(
  SpatialJ(
    [
      [0, 0],
      [1, 1],
      [2, 2],
    ],
    1
  ) * 1e12
) / 1e12; // => 5.142857142857
```

## See Also

[`NearestNeighborG`](../m-o/NearestNeighborG.md) and [`EmptySpaceF`](../d-e/EmptySpaceF.md) are its two inputs.
