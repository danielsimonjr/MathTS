# AnomalyDetection

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/spatial-and-clustering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/spatial-and-clustering.ts)

**Surfaces:** functions export

**Usage**

```ts
AnomalyDetection(data: NumericSequence | PointSet, opts?: AnomalyDetectionOptions): AnomalyDetectionResult
```

**See Also:** [`BesagL`](BesagL.md) · [`BinnedVariogramList`](BinnedVariogramList.md) · [`CentralFeature`](CentralFeature.md) · [`ClusterDissimilarityFunction`](ClusterDissimilarityFunction.md) · [`ClusteringMeasurements`](ClusteringMeasurements.md) · [`ComponentMeasurements`](ComponentMeasurements.md) · [`Dendrogram`](../d-e/Dendrogram.md) · [`EmptySpaceF`](../d-e/EmptySpaceF.md)
<!-- END GENERATED -->

Flags the anomalies of a list or point set.

## Details

- `AnomalyDetection(data, opts?)` reads a flat numeric list (or a point set, scored by its robust distances) and marks each element as anomalous by the modified-z-score detector; `opts` selects the test, its threshold (default `3.5`) and the missing-value handling, following `AnomalyDetectionOptions`.
- The result is `{ anomalies, indices, scores, threshold }`: the boolean mask, the 0-based indices of the flagged elements, their robust scores, and the threshold in force.

## Examples

### Basic Examples

```ts
const r = AnomalyDetection([1, 2, 3, 40]);
[r.indices, r.threshold]; // => [[3], 3.5]
```

## See Also

[`TransformAnomalies`](../../stochastic-processes/t-w/TransformAnomalies.md) transforms the flagged elements instead of reporting them.
