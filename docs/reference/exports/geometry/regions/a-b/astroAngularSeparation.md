# astroAngularSeparation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/geodesy-astro.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/geodesy-astro.ts)

**Surfaces:** functions export

**Usage**

```ts
astroAngularSeparation(pos1: AstroPositionObject | readonly [number, number], pos2: AstroPositionObject | readonly [number, number], opts?: AstroSeparationOptions): number
```

**See Also:** [`astroPosition`](astroPosition.md) · [`geoBoundingBox`](../g-h/geoBoundingBox.md) · [`geoBounds`](../g-h/geoBounds.md) · [`geoDestination`](../g-h/geoDestination.md) · [`geoDirection`](../g-h/geoDirection.md) · [`geoDisplacement`](../g-h/geoDisplacement.md) · [`geoPosition`](../g-h/geoPosition.md) · [`latitude`](../i-l/latitude.md)
<!-- END GENERATED -->

Spherical angular separation of two celestial positions (Mathematica `AstroAngularSeparation` parity).

## Details

- Uses the numerically stable `atan2(|u x v|, u . v)` formula between the two unit vectors.
- Inputs in different celestial frames (`ICRS`/`equatorial`, `galactic`, `ecliptic`) are converted automatically to one frame first.
- Returns degrees in `[0, 180]` by default; `{ units: 'rad' }` for radians.

## Examples

### Basic Examples

```ts
astroAngularSeparation([0, 0], [0, 90]); // => 90
```

## See Also

[`astroPosition`](astroPosition.md), [`geoDirection`](../g-h/geoDirection.md), and [`geoPosition`](../g-h/geoPosition.md).
