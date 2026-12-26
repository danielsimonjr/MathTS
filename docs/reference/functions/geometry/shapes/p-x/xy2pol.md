# xy2pol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/coordinates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/coordinates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
xy2pol(x: number, y: number): Coord2Tuple
xy2pol(point: readonly [number, number] | Float64Array): Coord2Tuple
xy2pol(points: ReadonlyArray<Coord2Input>): Coord2Tuple[]
xy2pol(point: readonly number[]): Coord2Tuple
```

**See Also:** [`cyl2xyz`](../a-n/cyl2xyz.md) · [`pol2xy`](pol2xy.md) · [`sph2xyz`](sph2xyz.md) · [`xyz2cyl`](xyz2cyl.md) · [`xyz2sph`](xyz2sph.md)
<!-- END GENERATED -->

Converts 2-D Cartesian `(x, y)` to polar `[r, theta]` (radians).

## Details

- Formulas: `r = hypot(x, y) >= 0`, `theta = atan2(y, x) ∈ (-π, π]`.
- Accepts scalar arguments `(x, y)`, one 2-element vector, a `Float64Array` of length 2, or an array of such vectors (batch returns an array of tuples).
- A NaN coordinate yields `[NaN, NaN]`; the origin maps to `[0, 0]` because `atan2(0, 0) = 0`.

## Examples

### Basic Examples

```ts
xy2pol(1, 1); // => [1.4142135623730951, 0.7853981633974483]
```

### Scope

```ts
xy2pol(-1, 0); // => [1, 3.141592653589793]
```

The negative `x`-axis maps to `theta = π` and the positive `x`-axis to `theta = 0`.

## See Also

[`pol2xy`](pol2xy.md) inverts the conversion; [`xyz2cyl`](xyz2cyl.md) extends polar to 3-D.
