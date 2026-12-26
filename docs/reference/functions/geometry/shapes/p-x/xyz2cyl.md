# xyz2cyl

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/coordinates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/coordinates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
xyz2cyl(x: number, y: number, z: number): Coord3Tuple
xyz2cyl(point: readonly [number, number, number] | Float64Array): Coord3Tuple
xyz2cyl(points: ReadonlyArray<Coord3Input>): Coord3Tuple[]
xyz2cyl(point: readonly number[]): Coord3Tuple
```

**See Also:** [`cyl2xyz`](../a-n/cyl2xyz.md) · [`pol2xy`](pol2xy.md) · [`sph2xyz`](sph2xyz.md) · [`xy2pol`](xy2pol.md) · [`xyz2sph`](xyz2sph.md)
<!-- END GENERATED -->

Converts 3-D Cartesian `(x, y, z)` to cylindrical `[r, theta, z]` (radians).

## Details

- Formulas: `r = hypot(x, y)`, `theta = atan2(y, x) ∈ (-π, π]`, `z` passes through unchanged.
- Accepts scalar arguments `(x, y, z)`, one 3-element vector, a `Float64Array` of length 3, or an array of such vectors (batch returns an array of tuples).
- A NaN `x` or `y` yields `[NaN, NaN, z]`; the axis (`x = y = 0`) maps to `theta = 0`.

## Examples

### Basic Examples

```ts
xyz2cyl(1, 1, 5); // => [1.4142135623730951, 0.7853981633974483, 5]
```

### Scope

```ts
xyz2cyl(3, 0, 7); // => [3, 0, 7]
```

## See Also

[`cyl2xyz`](../a-n/cyl2xyz.md) inverts the conversion; [`xyz2sph`](xyz2sph.md) reaches for the full 3-D polar form.
