# sph2xyz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/coordinates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/coordinates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sph2xyz(r: number, theta: number, phi: number): Coord3Tuple
sph2xyz(point: readonly [number, number, number] | Float64Array): Coord3Tuple
sph2xyz(points: ReadonlyArray<Coord3Input>): Coord3Tuple[]
sph2xyz(point: readonly number[]): Coord3Tuple
```

**See Also:** [`cyl2xyz`](../a-n/cyl2xyz.md) · [`pol2xy`](pol2xy.md) · [`xy2pol`](xy2pol.md) · [`xyz2cyl`](xyz2cyl.md) · [`xyz2sph`](xyz2sph.md)
<!-- END GENERATED -->

Converts spherical `(r, theta, phi)` (radians, Mathcad convention) to Cartesian `[x, y, z]`.

## Details

- `theta` is the azimuthal angle in the xy-plane from `+x` toward `+y`; `phi` is the polar (inclination) angle from the `+z` axis.
- Formulas: `x = r·sin(phi)·cos(theta)`, `y = r·sin(phi)·sin(theta)`, `z = r·cos(phi)`.
- Accepts scalar arguments `(r, theta, phi)`, one 3-element vector, a `Float64Array` of length 3, or an array of such vectors (batch returns an array of tuples).
- A NaN coordinate yields `[NaN, NaN, NaN]`; wrong vector lengths throw `RangeError`.

## Examples

### Basic Examples

```ts
sph2xyz(1, 0, Math.PI / 2); // => [1, 0, 6.123233995736766e-17]
```

### Scope

```ts
sph2xyz(Math.SQRT2, Math.PI / 4, Math.PI / 2); // => [1.0000000000000002, 1, 8.659560562354934e-17]
```

### Properties and Relations

`xyz2sph` inverts the conversion (see its page).

## See Also

[`xyz2sph`](xyz2sph.md) is the inverse; [`cyl2xyz`](../a-n/cyl2xyz.md) and [`coordinateTransform`](../a-n/coordinateTransform.md) handle the other systems.
