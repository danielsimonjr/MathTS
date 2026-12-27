# geoDirection

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/geodesy-astro.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/geodesy-astro.ts)

**Surfaces:** functions export

**Usage**

```ts
geoDirection(pos1: GeoPositionInput, pos2: GeoPositionInput, opts?: GeoOptions): number
```

**See Also:** [`astroAngularSeparation`](../a-b/astroAngularSeparation.md) · [`astroPosition`](../a-b/astroPosition.md) · [`geoBoundingBox`](geoBoundingBox.md) · [`geoBounds`](geoBounds.md) · [`geoDestination`](geoDestination.md) · [`geoDisplacement`](geoDisplacement.md) · [`geoPosition`](geoPosition.md) · [`latitude`](../i-l/latitude.md)
<!-- END GENERATED -->

Initial geodesic bearing from one position to another (Mathematica `GeoDirection` parity).

## Details

- Degrees clockwise from true north in `[0, 360)`.
- The WGS-84 ellipsoid (Vincenty inverse) is the default; `opts.model = 'sphere'` switches to the mean-radius sphere.
- `geoPosition`, tuples and position-object inputs share one code path with the other geodesy functions.

## Examples

### Basic Examples

```ts
geoDirection(geoPosition(0, 0), geoPosition(0, 90), { model: 'sphere' }); // => 90
```

### Scope

```ts
geoDirection(geoPosition(0, 0), geoPosition(0, -90), { model: 'sphere' }); // => 270
```

## See Also

[`geoDisplacement`](geoDisplacement.md), [`geoDestination`](geoDestination.md), and [`travelDistance`](../t-y/travelDistance.md).
