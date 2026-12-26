# travelDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-spatial-distances-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-spatial-distances-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
travelDistance(waypoints: readonly TravelWaypoint[], opts?: TravelDistanceOptions): number
```

**See Also:** [`sokalSneathDissimilarity`](../s/sokalSneathDissimilarity.md) · [`spatialBoundaryCorrection`](../s/spatialBoundaryCorrection.md) · [`spatialPointSelect`](../s/spatialPointSelect.md) · [`squaredEuclideanDistance`](../s/squaredEuclideanDistance.md) · [`transformationFunction`](transformationFunction.md) · [`transformationMatrix`](transformationMatrix.md) · [`travelTime`](travelTime.md) · [`unconstrainedParameters`](unconstrainedParameters.md)
<!-- END GENERATED -->

Travel distance over waypoints (Mathematica `TravelDistance` analog).

## Details

- Waypoints are geographic positions; the legs sum geodesic distances under the geodesy options (WGS-84 default, sphere available).
- The result is a number (kilometres by default).

## Examples

### Basic Examples

```ts
travelDistance(
  [
    [0, 0],
    [1, 0],
  ],
  { geodesy: { model: 'sphere' } }
); // => 110.57438855796008
```

## See Also

[`travelTime`](travelTime.md), [`geoDirection`](../g-h/geoDirection.md), and [`geoDisplacement`](../g-h/geoDisplacement.md).
