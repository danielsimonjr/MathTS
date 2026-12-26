# longitude

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/geodesy-astro.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/geodesy-astro.ts)

**Surfaces:** functions export

**Usage**

```ts
longitude(pos: GeoPositionInput): number
longitude(pos: readonly GeoPositionInput[]): number[]
```

**See Also:** [`astroAngularSeparation`](../a-b/astroAngularSeparation.md) · [`astroPosition`](../a-b/astroPosition.md) · [`geoBoundingBox`](../g-h/geoBoundingBox.md) · [`geoBounds`](../g-h/geoBounds.md) · [`geoDestination`](../g-h/geoDestination.md) · [`geoDirection`](../g-h/geoDirection.md) · [`geoDisplacement`](../g-h/geoDisplacement.md) · [`geoPosition`](../g-h/geoPosition.md)
<!-- END GENERATED -->

Longitude in degrees of a geographic position (Mathematica `Longitude` parity).

## Details

- Same input forms as `latitude` (position object, tuple, or arrays); an array input returns an array of longitudes.
- Values are degrees in `(-180, 180]`.

## Examples

### Basic Examples

```ts
longitude(geoPosition(37.8, -122.4)); // => -122.4
```

## See Also

[`latitude`](latitude.md), [`latitudeLongitude`](latitudeLongitude.md), and [`geoPosition`](../g-h/geoPosition.md).
