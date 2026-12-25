# SpatialMedian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/spatial-and-clustering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/spatial-and-clustering.ts)

**Surfaces:** functions export

**Usage**

```ts
SpatialMedian(points: NumericSequence, opts?: SpatialMedianOptions): number
SpatialMedian(points: PointSet, opts?: SpatialMedianOptions): number[]
```

**See Also:** [`AnomalyDetection`](../a-c/AnomalyDetection.md) · [`BesagL`](../a-c/BesagL.md) · [`BinnedVariogramList`](../a-c/BinnedVariogramList.md) · [`CentralFeature`](../a-c/CentralFeature.md) · [`ClusterDissimilarityFunction`](../a-c/ClusterDissimilarityFunction.md) · [`ClusteringMeasurements`](../a-c/ClusteringMeasurements.md) · [`ComponentMeasurements`](../a-c/ComponentMeasurements.md) · [`Dendrogram`](../d-e/Dendrogram.md)
<!-- END GENERATED -->

Spatial median (geometric median) of a data set.

## Details

- `SpatialMedian(points, opts?)` minimizes the sum of (Euclidean) distances over the flat sample or the point set, by Weiszfeld iteration; `opts` follows `SpatialMedianOptions` (metric, tolerance, iteration cap).
- A 1-D list reduces to the median; a point set returns one coordinate per axis.

## Examples

### Basic Examples

```ts
const m = SpatialMedian([
  [0, 0],
  [1, 1],
  [2, 0],
]);
[Math.round(m[0] * 1e12) / 1e12, Math.round(m[1] * 1e12) / 1e12]; // => [1, 0.577350269024]
```

## See Also

[`CentralFeature`](../a-c/CentralFeature.md) picks an existing data point instead of a computed one.
