# geoDisplacement

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/geodesy-astro.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/geodesy-astro.ts)

**Surfaces:** functions export

**Usage**

```ts
geoDisplacement(arg1: number | readonly [number, number] | GeoPositionObject, arg2?: number | GeoPositionInput | GeoOptions, opts?: GeoOptions): GeoDisplacementObject
```

**See Also:** [`astroAngularSeparation`](../a-b/astroAngularSeparation.md) · [`astroPosition`](../a-b/astroPosition.md) · [`geoBoundingBox`](geoBoundingBox.md) · [`geoBounds`](geoBounds.md) · [`geoDestination`](geoDestination.md) · [`geoDirection`](geoDirection.md) · [`geoPosition`](geoPosition.md) · [`latitude`](../i-l/latitude.md)
<!-- END GENERATED -->

Geodesic displacement, frozen or measured (Mathematica `GeoDisplacement` parity).

## Details

- Constructor form: `geoDisplacement(distance, bearing)` or `geoDisplacement([distance, bearing])` freezes `{ distance, bearing }` with distance in metres (`{ units: 'km' }` for kilometres).
- Measure form: `geoDisplacement(pos1, pos2, opts?)` computes the geodesic distance and initial bearing between the two positions.
- The same WGS-84/sphere model switch as `geoDirection` applies.

## Examples

### Basic Examples

```ts
geoDisplacement(1000, 45).distance; // => 1000
```

## See Also

[`geoDirection`](geoDirection.md), [`geoDestination`](geoDestination.md), and [`travelDistance`](../t-y/travelDistance.md).
