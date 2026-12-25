# ComponentMeasurements

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/spatial-and-clustering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/spatial-and-clustering.ts)

**Surfaces:** functions export

**Usage**

```ts
ComponentMeasurements(grid: readonly (readonly number[])[], opts?: ComponentMeasurementsOptions): ComponentMeasurementEntry[]
```

**See Also:** [`AnomalyDetection`](AnomalyDetection.md) · [`BesagL`](BesagL.md) · [`BinnedVariogramList`](BinnedVariogramList.md) · [`CentralFeature`](CentralFeature.md) · [`ClusterDissimilarityFunction`](ClusterDissimilarityFunction.md) · [`ClusteringMeasurements`](ClusteringMeasurements.md) · [`Dendrogram`](../d-e/Dendrogram.md) · [`EmptySpaceF`](../d-e/EmptySpaceF.md)
<!-- END GENERATED -->

Connected-component measurements of a grid.

## Details

- `ComponentMeasurements(grid, opts?)` labels the connected non-zero cells of the numeric grid and returns one `ComponentMeasurementEntry` per component: `label`, `count`, `area`, `centroid`, `boundingBox`, `perimeter`, `equivalentDiskRadius`, `circularity`, `orientation`, `elongation`, and the intensity aggregates `meanIntensity`, `minIntensity`, `maxIntensity`.
- `opts` follows `ComponentMeasurementsOptions` (connectivity and measurement selection).

## Examples

### Basic Examples

```ts
const r = ComponentMeasurements([
  [0, 1],
  [1, 0],
]);
[r.length, r[0].label]; // => [1, 1]
```

## See Also

[`ClusteringMeasurements`](ClusteringMeasurements.md) measures point clusters instead of grid components.
