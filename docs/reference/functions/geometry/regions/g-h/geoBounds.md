# geoBounds

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/geodesy-astro.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/geodesy-astro.ts)

**Surfaces:** functions export

**Usage**

```ts
geoBounds(positions: readonly GeoPositionInput[]): [[number, number], [number, number]]
```

**See Also:** [`astroAngularSeparation`](../a-b/astroAngularSeparation.md) · [`astroPosition`](../a-b/astroPosition.md) · [`geoBoundingBox`](geoBoundingBox.md) · [`geoDestination`](geoDestination.md) · [`geoDirection`](geoDirection.md) · [`geoDisplacement`](geoDisplacement.md) · [`geoPosition`](geoPosition.md) · [`latitude`](../i-l/latitude.md)
<!-- END GENERATED -->

Geographic latitude/longitude bounds of a position list (Mathematica `GeoBounds` parity).

## Details

- Input is a non-empty array of positions; the result is `[[latMin, latMax], [lonMin, lonMax]]` in degrees.
- Antimeridian wraparound is absorbed: the smaller longitudinal arc containing all points wins.
- Latitudes clamp to the poles; longitudes span the smallest covering arc.

## Examples

### Basic Examples

```ts
geoBounds([geoPosition(10, 20), geoPosition(30, 40)]); // => [[10, 30], [20, 40]]
```

## See Also

[`geoBoundingBox`](geoBoundingBox.md), [`geoPosition`](geoPosition.md), and [`regionBounds`](../r-1/regionBounds.md).
