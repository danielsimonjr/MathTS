# BinnedVariogramList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/spatial-and-clustering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/spatial-and-clustering.ts)

**Surfaces:** functions export

**Usage**

```ts
BinnedVariogramList(locations: PointSet | NumericSequence, values: NumericSequence, opts?: BinnedVariogramOptions): BinnedVariogramResult
```

**See Also:** [`AnomalyDetection`](AnomalyDetection.md) · [`BesagL`](BesagL.md) · [`CentralFeature`](CentralFeature.md) · [`ClusterDissimilarityFunction`](ClusterDissimilarityFunction.md) · [`ClusteringMeasurements`](ClusteringMeasurements.md) · [`ComponentMeasurements`](ComponentMeasurements.md) · [`Dendrogram`](../d-e/Dendrogram.md) · [`EmptySpaceF`](../d-e/EmptySpaceF.md)
<!-- END GENERATED -->

Binned empirical semivariogram of paired observations.

## Details

- `BinnedVariogramList(locations, values, opts?)` builds the distance bins over the point pairs of `locations` (a point set or 1-D locations) with values `values`, and reports `{ distances, semivariances, counts, edges }`: the bin-center distances, the mean semivariance per bin (`null` for an empty bin), the pair counts, and the bin edges of `opts.maxLag` and `opts.numBins`.

## Examples

### Basic Examples

```ts
const r = BinnedVariogramList(
  [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  [1, 2, 3]
);
[Math.round(r.counts[9] - 2), r.counts[9]]; // => [0, 2]
```

## See Also

[`VariogramModel`](../t-x/VariogramModel.md) and [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) fit a model to such bins.
