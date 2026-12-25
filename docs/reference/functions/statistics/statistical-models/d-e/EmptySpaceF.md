# EmptySpaceF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/spatial-and-clustering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/spatial-and-clustering.ts)

**Surfaces:** functions export

**Usage**

```ts
EmptySpaceF(points: PointSet, r: number, opts?: EmptySpaceFOptions): number
EmptySpaceF(points: PointSet, r: readonly number[], opts?: EmptySpaceFOptions): number[]
EmptySpaceF(points: PointSet, r?: undefined, opts?: EmptySpaceFOptions): PointStatisticEstimator
```

**See Also:** [`AnomalyDetection`](../a-c/AnomalyDetection.md) · [`BesagL`](../a-c/BesagL.md) · [`BinnedVariogramList`](../a-c/BinnedVariogramList.md) · [`CentralFeature`](../a-c/CentralFeature.md) · [`ClusterDissimilarityFunction`](../a-c/ClusterDissimilarityFunction.md) · [`ClusteringMeasurements`](../a-c/ClusteringMeasurements.md) · [`ComponentMeasurements`](../a-c/ComponentMeasurements.md) · [`Dendrogram`](Dendrogram.md)
<!-- END GENERATED -->

Empty-space function of a point pattern.

## Details

- `EmptySpaceF(points, r?, opts?)` computes the F function — the distribution of the distance from a fixed reference point to the nearest pattern point — at `r` (a number, a list, or omitted to receive a `PointStatisticEstimator`); `opts` carries the region and simulation settings of `EmptySpaceFOptions`.
- Under complete spatial randomness `F(r)` approaches `1 - exp(-lambda * v_d * r^d)`; values below it mean clustering.

## Examples

### Basic Examples

```ts
Math.round(
  EmptySpaceF(
    [
      [0, 0],
      [1, 1],
    ],
    0.7
  ) * 1e12
) / 1e12; // => 0.7616
```

## See Also

[`BesagL`](../a-c/BesagL.md) is the K-based statistic of the same family.
