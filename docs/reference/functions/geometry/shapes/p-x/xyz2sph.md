# xyz2sph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/coordinates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/coordinates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
xyz2sph(x: number, y: number, z: number): Coord3Tuple
xyz2sph(point: readonly [number, number, number] | Float64Array): Coord3Tuple
xyz2sph(points: ReadonlyArray<Coord3Input>): Coord3Tuple[]
xyz2sph(point: readonly number[]): Coord3Tuple
```

**See Also:** [`cyl2xyz`](../a-n/cyl2xyz.md) · [`pol2xy`](pol2xy.md) · [`sph2xyz`](sph2xyz.md) · [`xy2pol`](xy2pol.md) · [`xyz2cyl`](xyz2cyl.md)
<!-- END GENERATED -->

Converts 3-D Cartesian `(x, y, z)` to spherical `[r, theta, phi]` (radians, Mathcad convention).

## Details

- Returns `r = hypot(x, y, z)`, azimuthal `theta = atan2(y, x) ∈ (-π, π]`, and polar `phi = acos(clamp(z / r, -1, 1)) ∈ [0, π]`.
- The origin (`r = 0`) maps to `[0, 0, 0]`: the angles are undefined there, and `0` is the chosen value.
- Accepts scalar arguments `(x, y, z)`, one 3-element vector, a `Float64Array` of length 3, or an array of such vectors (batch returns an array of tuples).
- The `clamp` before `acos` protects against a ratio outside `[-1, 1]` from rounding.

## Examples

### Basic Examples

```ts
xyz2sph(1, 1, 1); // => [1.7320508075688772, 0.7853981633974483, 0.9553166181245092]
```

### Scope

```ts
xyz2sph(0, 0, 0); // => [0, 0, 0]
```

## See Also

[`sph2xyz`](sph2xyz.md) inverts the conversion; [`coordinateTransform`](../a-n/coordinateTransform.md) does any-pair system conversion.
