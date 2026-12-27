# astroPosition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/geodesy-astro.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/geodesy-astro.ts)

**Surfaces:** functions export

**Usage**

```ts
astroPosition(lonOrTuple: number | readonly [number, number] | AstroPositionObject, latOrOpts?: number | AstroPositionOptions, opts?: AstroPositionOptions): AstroPositionObject
```

**See Also:** [`astroAngularSeparation`](astroAngularSeparation.md) · [`geoBoundingBox`](../g-h/geoBoundingBox.md) · [`geoBounds`](../g-h/geoBounds.md) · [`geoDestination`](../g-h/geoDestination.md) · [`geoDirection`](../g-h/geoDirection.md) · [`geoDisplacement`](../g-h/geoDisplacement.md) · [`geoPosition`](../g-h/geoPosition.md) · [`latitude`](../i-l/latitude.md)
<!-- END GENERATED -->

Celestial position object (Mathematica `AstroPosition` parity).

## Details

- `astroPosition([lon, lat])` builds a position in the default `ICRS` frame; `astroPosition(lon, lat, opts)` names the frame, and `elevation/units` options carry through.
- Supported frames: `ICRS`, `equatorial`, `galactic`, and `ecliptic`; conversions between them use the exact IAU 2006 J2000 matrices.
- Components are degrees by default.

## Examples

### Basic Examples

```ts
astroPosition([0, 0]).frame; // => "ICRS"
```

## See Also

[`astroAngularSeparation`](astroAngularSeparation.md), [`geoPosition`](../g-h/geoPosition.md), and [`eulerAngles`](../d-f/eulerAngles.md).
