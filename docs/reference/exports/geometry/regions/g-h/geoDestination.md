# geoDestination

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/geodesy-astro.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/geodesy-astro.ts)

**Surfaces:** functions export

**Usage**

```ts
geoDestination(start: GeoPositionInput, dispOrDist: GeoDisplacementObject | readonly [number, number] | number, bearingOrOpts?: number | GeoOptions, opts?: GeoOptions): GeoPositionObject
```

**See Also:** [`astroAngularSeparation`](../a-b/astroAngularSeparation.md) · [`astroPosition`](../a-b/astroPosition.md) · [`geoBoundingBox`](geoBoundingBox.md) · [`geoBounds`](geoBounds.md) · [`geoDirection`](geoDirection.md) · [`geoDisplacement`](geoDisplacement.md) · [`geoPosition`](geoPosition.md) · [`latitude`](../i-l/latitude.md)
<!-- END GENERATED -->

Destination position along a geodesic (Mathematica `GeoDestination` parity).

## Details

- Inputs: a `GeoDisplacementObject`, a `[distance, bearing]` tuple, or a distance scalar plus bearing argument.
- Default model is the WGS-84 ellipsoid (Vincenty direct); `opts.model = 'sphere'` uses the mean-radius sphere.
- Returns a `GeoPositionObject`; the distance is in metres unless `{ units: 'km' }` was frozen into the displacement.

## Examples

### Basic Examples

```ts
geoDestination(geoPosition(0, 0), 100000, 45, { model: 'sphere' }).latitude; // => 0.6359024713374252
```

## See Also

[`geoDisplacement`](geoDisplacement.md), [`geoDirection`](geoDirection.md), and [`travelTime`](../t-y/travelTime.md).
