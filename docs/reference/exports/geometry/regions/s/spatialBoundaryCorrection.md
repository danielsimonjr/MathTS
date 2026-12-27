# spatialBoundaryCorrection

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-spatial-distances-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-spatial-distances-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
spatialBoundaryCorrection(points: readonly (readonly number[])[], region: SpatialRegionObject, radius: number, method?: SpatialBoundaryCorrectionMethod): SpatialBoundaryCorrectionResult
```

**See Also:** [`sokalSneathDissimilarity`](sokalSneathDissimilarity.md) · [`spatialPointSelect`](spatialPointSelect.md) · [`squaredEuclideanDistance`](squaredEuclideanDistance.md) · [`transformationFunction`](../t-y/transformationFunction.md) · [`transformationMatrix`](../t-y/transformationMatrix.md) · [`travelDistance`](../t-y/travelDistance.md) · [`travelTime`](../t-y/travelTime.md) · [`unconstrainedParameters`](../t-y/unconstrainedParameters.md)
<!-- END GENERATED -->

Edge correction for spatial point-pattern statistics (Mathematica `SpatialBoundaryCorrection` parity).

## Details

- Compensates for unobserved area near the window boundary with `method`-specific weighting (default `'BorderMargin'`); unknown methods throw.
- Feeds the intensity estimators that the point-pattern helpers share with `RandomPointConfiguration`.
- Inputs are 3-D points, the observation region, and a radius.

## Examples

### Basic Examples

```ts
const bc = spatialBoundaryCorrection([[0.5, 0.5, 0.5]], cuboid([0, 0, 0], [1, 1, 1]), 1);
Object.keys(bc).length > 0; // => true
```

## See Also

[`RandomPointConfiguration`](../r-1/RandomPointConfiguration.md), [`spatialPointSelect`](spatialPointSelect.md), and [`spatialObservationRegionQ`](spatialObservationRegionQ.md).
