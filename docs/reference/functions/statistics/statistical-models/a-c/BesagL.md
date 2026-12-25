# BesagL

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/spatial-and-clustering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/spatial-and-clustering.ts)

**Surfaces:** functions export

**Usage**

```ts
BesagL(points: PointSet, r: number, opts?: BesagLOptions): number
BesagL(points: PointSet, r: readonly number[], opts?: BesagLOptions): number[]
BesagL(points: PointSet, r?: undefined, opts?: BesagLOptions): PointStatisticEstimator
```

**See Also:** [`AnomalyDetection`](AnomalyDetection.md) · [`BinnedVariogramList`](BinnedVariogramList.md) · [`CentralFeature`](CentralFeature.md) · [`ClusterDissimilarityFunction`](ClusterDissimilarityFunction.md) · [`ClusteringMeasurements`](ClusteringMeasurements.md) · [`ComponentMeasurements`](ComponentMeasurements.md) · [`Dendrogram`](../d-e/Dendrogram.md) · [`EmptySpaceF`](../d-e/EmptySpaceF.md)
<!-- END GENERATED -->

Besag's L function of a point pattern.

## Details

- `BesagL(points, r?, opts?)` computes `L(r) = sqrt(K(r) / v_d)` — the square-root normalizing of Ripley's K — at the distance `r` (a number, a list, or omitted to receive a `PointStatisticEstimator` over the points); `opts` carries the region and edge-correction settings of `BesagLOptions`.
- Under complete spatial randomness `L(r)` equals `r`; values above it mean clustering, below it inhibition.

## Examples

### Basic Examples

```ts
BesagL(
  [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  1
); // => 0
```

## See Also

[`EmptySpaceF`](../d-e/EmptySpaceF.md) is the other point-pattern statistic of the file.
