# spatialPointSelect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-spatial-distances-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-spatial-distances-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
spatialPointSelect<A extends Record<string, unknown>>(data: SpatialPointCollection<A>, criterion: SpatialRegionObject | ((point: readonly number[], annotation: A | undefined, index: number) => boolean) | Readonly<Record<string, unknown>>): SpatialPointCollection<A>
spatialPointSelect(data: readonly (readonly number[])[], criterion: SpatialRegionObject | ((point: readonly number[], annotation: undefined, index: number) => boolean)): number[][]
```

**See Also:** [`sokalSneathDissimilarity`](sokalSneathDissimilarity.md) · [`spatialBoundaryCorrection`](spatialBoundaryCorrection.md) · [`squaredEuclideanDistance`](squaredEuclideanDistance.md) · [`transformationFunction`](../t-y/transformationFunction.md) · [`transformationMatrix`](../t-y/transformationMatrix.md) · [`travelDistance`](../t-y/travelDistance.md) · [`travelTime`](../t-y/travelTime.md) · [`unconstrainedParameters`](../t-y/unconstrainedParameters.md)
<!-- END GENERATED -->

Filter point-pattern data by a criterion (Mathematica `Select` over spatial data parity).

## Details

- `spatialPointSelect(data, criterion)` keeps the points (and their annotations) satisfying the criterion; `data` holds point arrays with optional per-point annotations.
- The result is a fresh point collection with compacted indices.

## Examples

### Basic Examples

```ts
const sel = spatialPointSelect([[0], [5]], (p) => p[0] < 2);
sel.length; // => 1
```

## See Also

[`spatialObservationRegionQ`](spatialObservationRegionQ.md), [`RandomPointConfiguration`](../r-1/RandomPointConfiguration.md), and [`ripleyRassonRegion`](../r-2/ripleyRassonRegion.md).
