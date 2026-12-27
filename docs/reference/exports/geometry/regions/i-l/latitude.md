# latitude

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/geodesy-astro.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/geodesy-astro.ts)

**Surfaces:** functions export

**Usage**

```ts
latitude(pos: GeoPositionInput): number
latitude(pos: readonly GeoPositionInput[]): number[]
```

**See Also:** [`astroAngularSeparation`](../a-b/astroAngularSeparation.md) · [`astroPosition`](../a-b/astroPosition.md) · [`geoBoundingBox`](../g-h/geoBoundingBox.md) · [`geoBounds`](../g-h/geoBounds.md) · [`geoDestination`](../g-h/geoDestination.md) · [`geoDirection`](../g-h/geoDirection.md) · [`geoDisplacement`](../g-h/geoDisplacement.md) · [`geoPosition`](../g-h/geoPosition.md)
<!-- END GENERATED -->

Latitude in degrees of a geographic position (Mathematica `Latitude` parity).

## Details

- Accepts a `GeoPositionObject`, a `[lat, lon]` (or `[lat, lon, elevation]`) tuple, or an array of positions; an array input returns an array of latitudes.
- Values are degrees in `[-90, 90]`.

## Examples

### Basic Examples

```ts
latitude(geoPosition(37.8, -122.4)); // => 37.8
```

## See Also

[`longitude`](longitude.md), [`latitudeLongitude`](latitudeLongitude.md), and [`geoPosition`](../g-h/geoPosition.md).
