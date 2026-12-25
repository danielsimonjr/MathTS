# ClusteringMeasurements

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/spatial-and-clustering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/spatial-and-clustering.ts)

**Surfaces:** functions export

**Usage**

```ts
ClusteringMeasurements(data: PointSet, labels: readonly (number | string)[], opts?: ClusteringMeasurementsOptions): ClusteringMeasurementsResult
```

**See Also:** [`AnomalyDetection`](AnomalyDetection.md) · [`BesagL`](BesagL.md) · [`BinnedVariogramList`](BinnedVariogramList.md) · [`CentralFeature`](CentralFeature.md) · [`ClusterDissimilarityFunction`](ClusterDissimilarityFunction.md) · [`ComponentMeasurements`](ComponentMeasurements.md) · [`Dendrogram`](../d-e/Dendrogram.md) · [`EmptySpaceF`](../d-e/EmptySpaceF.md)
<!-- END GENERATED -->

Quality measures of a clustering.

## Details

- `ClusteringMeasurements(data, labels, opts?)` reads the observation matrix `data` with its cluster `labels` and reports the clustering quality indices: the mean `silhouette` with the per-observation `silhouetteSamples`, the Calinski-Harabasz index, the Davies-Bouldin index, the Dunn index, and the within- and between-cluster sums of squares `wcss` and `bcss`.
- `opts` follows `ClusteringMeasurementsOptions` (the distance metric).

## Examples

### Basic Examples

```ts
const r = ClusteringMeasurements(
  [
    [0, 0],
    [0, 1],
    [5, 5],
  ],
  [0, 0, 1]
);
[Math.round(r.silhouette * 1e12) / 1e12, Math.round(r.wcss * 1e12) / 1e12];
// => [0.567468293958, 0.5]
```

## See Also

[`kmeans`](../g-k/kmeans.md) produces the labels these indices judge.
