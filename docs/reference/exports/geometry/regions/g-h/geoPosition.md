# geoPosition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/geodesy-astro.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/geodesy-astro.ts)

**Surfaces:** functions export

**Usage**

```ts
geoPosition(latOrTuple: number | readonly number[], lonOrDatum?: number | GeoModel, elevation?: number, datum?: GeoModel): GeoPositionObject
```

**See Also:** [`astroAngularSeparation`](../a-b/astroAngularSeparation.md) · [`astroPosition`](../a-b/astroPosition.md) · [`geoBoundingBox`](geoBoundingBox.md) · [`geoBounds`](geoBounds.md) · [`geoDestination`](geoDestination.md) · [`geoDirection`](geoDirection.md) · [`geoDisplacement`](geoDisplacement.md) · [`latitude`](../i-l/latitude.md)
<!-- END GENERATED -->

Construct a geographic position (Mathematica `GeoPosition[{lat, lon, ...}]` parity).

## Details

- `geoPosition(lat, lon)` or `geoPosition([lat, lon, elevation?])` builds a `GeoPositionObject` with a `_type` tag, degrees, and the `WGS84` datum by default.
- `longitude`, `latitude` and `latitudeLongitude` read the components back; bounds and bearings accept the object or the raw tuple.

## Examples

### Basic Examples

```ts
geoPosition(37.8, -122.4).latitude; // => 37.8
```

### Scope

```ts
latitudeLongitude(geoPosition([37.8, -122.4])); // => [37.8, -122.4]
```

## See Also

[`latitude`](../i-l/latitude.md), [`longitude`](../i-l/longitude.md), and [`geoDestination`](geoDestination.md).
