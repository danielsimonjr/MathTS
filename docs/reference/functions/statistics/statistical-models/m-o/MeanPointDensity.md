# MeanPointDensity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/spatial-and-clustering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/spatial-and-clustering.ts)

**Surfaces:** functions export

**Usage**

```ts
MeanPointDensity(points: PointSet | NumericSequence, region?: SpatialRegionSpec): number
```

**See Also:** [`AnomalyDetection`](../a-c/AnomalyDetection.md) · [`BesagL`](../a-c/BesagL.md) · [`BinnedVariogramList`](../a-c/BinnedVariogramList.md) · [`CentralFeature`](../a-c/CentralFeature.md) · [`ClusterDissimilarityFunction`](../a-c/ClusterDissimilarityFunction.md) · [`ClusteringMeasurements`](../a-c/ClusteringMeasurements.md) · [`ComponentMeasurements`](../a-c/ComponentMeasurements.md) · [`Dendrogram`](../d-e/Dendrogram.md)
<!-- END GENERATED -->

Mean point density of a configuration.

## Details

- `MeanPointDensity(points, region?)` counts the points of the point set (or 1-D list) per unit area of the region: an explicit region carries `volume` or `bounds`; without one it is the smallest area covering the points (the 2-D convex hull when it has area, the bounding box otherwise).
- An empty point set throws; a zero-volume region yields `Infinity`.

## Examples

### Basic Examples

```ts
MeanPointDensity(
  [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  {
    bounds: [
      [0, 2],
      [0, 2],
    ],
  }
); // => 0.75
MeanPointDensity([
  [0, 0],
  [1, 1],
  [2, 2],
]); // => 0.75
```

## See Also

[`SpatialPointEstimator`](.) and the point-process functions of the stochastic-process category consume such densities.
