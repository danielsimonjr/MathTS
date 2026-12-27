# CentralFeature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/spatial-and-clustering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/spatial-and-clustering.ts)

**Surfaces:** functions export

**Usage**

```ts
CentralFeature(data: NumericSequence, opts?: CentralFeatureOptions): number
CentralFeature(data: PointSet, opts?: CentralFeatureOptions): number[]
```

**See Also:** [`AnomalyDetection`](AnomalyDetection.md) · [`BesagL`](BesagL.md) · [`BinnedVariogramList`](BinnedVariogramList.md) · [`ClusterDissimilarityFunction`](ClusterDissimilarityFunction.md) · [`ClusteringMeasurements`](ClusteringMeasurements.md) · [`ComponentMeasurements`](ComponentMeasurements.md) · [`Dendrogram`](../d-e/Dendrogram.md) · [`EmptySpaceF`](../d-e/EmptySpaceF.md)
<!-- END GENERATED -->

Most representative point of a data set.

## Details

- `CentralFeature(data, opts?)` returns the data point closest to the mean of its own distance profile: for a flat numeric list the scalar nearest the mean, for a point set the row minimising the summed distance to the other points; `opts` follows `CentralFeatureOptions` (the distance metric).

## Examples

### Basic Examples

```ts
CentralFeature([1, 2, 3]); // => 2
```

## See Also

[`SpatialMedian`](../s/SpatialMedian.md) minimizes total distance instead of distance to the mean.
