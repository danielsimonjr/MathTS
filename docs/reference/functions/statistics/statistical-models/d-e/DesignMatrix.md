# DesignMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
DesignMatrix(data: SpatialPointCloud, basisOrOpts?: readonly DesignBasisTerm[] | DesignMatrixBasisOptions): number[][]
```

**See Also:** [`HistogramPointDensity`](../g-k/HistogramPointDensity.md) · [`MeanShift`](../m-o/MeanShift.md) · [`NearestNeighborG`](../m-o/NearestNeighborG.md) · [`PairCorrelationG`](../p-r/PairCorrelationG.md) · [`SmoothPointDensity`](../s/SmoothPointDensity.md) · [`SpatialEstimate`](../s/SpatialEstimate.md) · [`SpatialEstimatorFunction`](../s/SpatialEstimatorFunction.md) · [`SpatialJ`](../s/SpatialJ.md)
<!-- END GENERATED -->

Design matrix over a spatial point cloud and a trend basis.

## Details

- `DesignMatrix(data, basisOrOpts?)` expands the point cloud (one point per row) to the design columns of the trend basis — `basisOrOpts` a term list (`DesignBasisTerm` exponent pairs) or a `DesignMatrixBasisOptions` object (degree, names) — returning the plain `n x m` numeric matrix.

## Examples

### Basic Examples

```ts
DesignMatrix(
  [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  { degree: 1 }
); // => [[1, 0, 0], [1, 1, 1], [1, 2, 2]]
```

## See Also

[`x2fx`](../t-x/x2fx.md) expands generic predictor matrices.
