# ClusterDissimilarityFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/spatial-and-clustering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/spatial-and-clustering.ts)

**Surfaces:** functions export

**Usage**

```ts
ClusterDissimilarityFunction(method?: 'single' | 'complete' | 'average' | 'ward' | 'centroid' | 'hausdorff', metric?: ClusterDistanceMetricName): (clusterA: PointSet, clusterB: PointSet) => number
```

**See Also:** [`AnomalyDetection`](AnomalyDetection.md) · [`BesagL`](BesagL.md) · [`BinnedVariogramList`](BinnedVariogramList.md) · [`CentralFeature`](CentralFeature.md) · [`ClusteringMeasurements`](ClusteringMeasurements.md) · [`ComponentMeasurements`](ComponentMeasurements.md) · [`Dendrogram`](../d-e/Dendrogram.md) · [`EmptySpaceF`](../d-e/EmptySpaceF.md)
<!-- END GENERATED -->

Inter-cluster distance of a named linkage method.

## Details

- `ClusterDissimilarityFunction(method?, metric?)` returns a reusable `(clusterA, clusterB) => number` callback implementing the inter-cluster distance of `method` (`'single'` default, `'complete'`, `'average'`, `'ward'`, `'centroid'` or `'hausdorff'`) under the pairwise distance `metric` (`ClusterDistanceMetricName`, default Euclidean).

## Examples

### Basic Examples

```ts
const d = ClusterDissimilarityFunction('single');
Math.round(d([[0, 0]], [[5, 5]]) * 1e12) / 1e12; // => 7.071067811865
```

## See Also

[`linkage`](../../spatial-clustering/i-p/linkage.md) runs the same criteria over a full data set.
