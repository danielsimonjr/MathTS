# travelTime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-spatial-distances-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-spatial-distances-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
travelTime(waypoints: readonly TravelWaypoint[], opts?: TravelTimeOptions): number
```

**See Also:** [`sokalSneathDissimilarity`](../s/sokalSneathDissimilarity.md) · [`spatialBoundaryCorrection`](../s/spatialBoundaryCorrection.md) · [`spatialPointSelect`](../s/spatialPointSelect.md) · [`squaredEuclideanDistance`](../s/squaredEuclideanDistance.md) · [`transformationFunction`](transformationFunction.md) · [`transformationMatrix`](transformationMatrix.md) · [`travelDistance`](travelDistance.md) · [`unconstrainedParameters`](unconstrainedParameters.md)
<!-- END GENERATED -->

Travel time over waypoints (Mathematica `TravelTime` analog).

## Details

- Sums leg travel times from the geodesic distances under a speed model; the geodesy options match `travelDistance`.
- The result is a number (seconds by default).

## Examples

### Basic Examples

```ts
travelTime([
  [0, 0],
  [1, 0],
]); // => 7961.355976173125
```

## See Also

[`travelDistance`](travelDistance.md), [`geoDestination`](../g-h/geoDestination.md), and [`geoDisplacement`](../g-h/geoDisplacement.md).
