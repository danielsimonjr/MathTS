# latitudeLongitude

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/geodesy-astro.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/geodesy-astro.ts)

**Surfaces:** functions export

**Usage**

```ts
latitudeLongitude(pos: GeoPositionInput): [number, number]
latitudeLongitude(pos: readonly GeoPositionInput[]): [number, number][]
```

**See Also:** [`astroAngularSeparation`](../a-b/astroAngularSeparation.md) · [`astroPosition`](../a-b/astroPosition.md) · [`geoBoundingBox`](../g-h/geoBoundingBox.md) · [`geoBounds`](../g-h/geoBounds.md) · [`geoDestination`](../g-h/geoDestination.md) · [`geoDirection`](../g-h/geoDirection.md) · [`geoDisplacement`](../g-h/geoDisplacement.md) · [`geoPosition`](../g-h/geoPosition.md)
<!-- END GENERATED -->

`[latitude, longitude]` pair of a geographic position (Mathematica `LatitudeLongitude` parity).

## Details

- Accepts the same input forms as `latitude` and `longitude`, including arrays of positions (which produce arrays of tuples).
- Components are degrees.

## Examples

### Basic Examples

```ts
latitudeLongitude(geoPosition(37.8, -122.4)); // => [37.8, -122.4]
```

## See Also

[`latitude`](latitude.md), [`longitude`](longitude.md), and [`geoPosition`](../g-h/geoPosition.md).
