# geoBoundingBox

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/geodesy-astro.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/geodesy-astro.ts)

**Surfaces:** functions export

**Usage**

```ts
geoBoundingBox(positions: readonly GeoPositionInput[]): GeoBoundingBoxResult
```

**See Also:** [`astroAngularSeparation`](../a-b/astroAngularSeparation.md) · [`astroPosition`](../a-b/astroPosition.md) · [`geoBounds`](geoBounds.md) · [`geoDestination`](geoDestination.md) · [`geoDirection`](geoDirection.md) · [`geoDisplacement`](geoDisplacement.md) · [`geoPosition`](geoPosition.md) · [`latitude`](../i-l/latitude.md)
<!-- END GENERATED -->

South-west / north-east corners of a geographic bounding box (Mathematica `GeoBoundingBox` parity).

## Details

- Returns `{ sw, ne }` as `GeoPositionObject` values, from the same bounds logic as `geoBounds`.
- Input is a non-empty array of positions.

## Examples

### Basic Examples

```ts
geoBoundingBox([geoPosition(10, 20), geoPosition(30, 40)]).sw.latitude; // => 10
geoBoundingBox([geoPosition(10, 20), geoPosition(30, 40)]).ne.longitude; // => 40
```

## See Also

[`geoBounds`](geoBounds.md), [`geoPosition`](geoPosition.md), and [`regionBounds`](../r-1/regionBounds.md).
