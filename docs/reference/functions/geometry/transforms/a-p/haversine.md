# haversine

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/geodesy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/geodesy.ts)

**Surfaces:** functions export

**Usage**

```ts
haversine(lat1: number, lon1: number, lat2: number, lon2: number, radius?: number): number
```

**See Also:** [`slerp`](../q-t/slerp.md)
<!-- END GENERATED -->

Great-circle distance between two latitude/longitude points given in degrees.

## Details

- Inputs `lat1, lon1, lat2, lon2` are in **degrees**; the result is in the units of `radius`, which defaults to `EARTH_RADIUS_KM` (6371.0088 km, mean Earth radius).
- The haversine formula is numerically safe at small angular separations, where the spherical law of cosines loses digits.
- Radius units are free: pass a unit sphere (`radius = 1`) to get the central angle in radians.

## Examples

### Basic Examples

```ts
haversine(52.52, 13.405, 48.8566, 2.3522); // Berlin to Paris
// => 877.4645379215092
```

### Scope

```ts
haversine(0, 0, 0, 1, 1); // one degree of longitude on a unit sphere, the angle in radians
// => 0.01745329252
```

## See Also

[`slerp`](../q-t/slerp.md) interpolates two directions; `geoDistance`-style helpers live in the [`regions`](../../polyshape/p-t/regions.md) category for the full geodesy surface.
