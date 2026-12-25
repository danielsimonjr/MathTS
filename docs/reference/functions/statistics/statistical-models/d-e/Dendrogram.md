# Dendrogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/spatial-and-clustering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/spatial-and-clustering.ts)

**Surfaces:** functions export

**Usage**

```ts
Dendrogram(data: PointSet, opts?: WolframDendrogramOptions): WolframDendrogramResult
```

**See Also:** [`AnomalyDetection`](../a-c/AnomalyDetection.md) · [`BesagL`](../a-c/BesagL.md) · [`BinnedVariogramList`](../a-c/BinnedVariogramList.md) · [`CentralFeature`](../a-c/CentralFeature.md) · [`ClusterDissimilarityFunction`](../a-c/ClusterDissimilarityFunction.md) · [`ClusteringMeasurements`](../a-c/ClusteringMeasurements.md) · [`ComponentMeasurements`](../a-c/ComponentMeasurements.md) · [`EmptySpaceF`](EmptySpaceF.md)
<!-- END GENERATED -->

Hierarchical clustering dendrogram of a point set.

## Details

- `Dendrogram(data, opts?)` links the rows of the point set (or a 1-D list) and returns the Wolfram-style result `{ linkage, root, leavesOrder }`: the linkage matrix rows, the readable root node (`id`, `height`, `size`, `left`, `right`) and the left-to-right leaf order.
- `opts` follows `WolframDendrogramOptions` (the linkage method, distance metric, and height settings).

## Examples

### Basic Examples

```ts
const r = Dendrogram([
  [0, 0],
  [0, 1],
  [5, 5],
]);
[r.linkage.length, r.leavesOrder]; // => [2, [2, 0, 1]]
```

## See Also

[`leavesList`](../../spatial-clustering/i-p/leavesList.md) reads the leaf order of an existing linkage matrix.
