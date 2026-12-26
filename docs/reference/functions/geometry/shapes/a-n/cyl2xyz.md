# cyl2xyz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/coordinates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/coordinates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cyl2xyz(r: number, theta: number, z: number): Coord3Tuple
cyl2xyz(point: readonly [number, number, number] | Float64Array): Coord3Tuple
cyl2xyz(points: ReadonlyArray<Coord3Input>): Coord3Tuple[]
cyl2xyz(point: readonly number[]): Coord3Tuple
```

**See Also:** [`pol2xy`](../p-x/pol2xy.md) · [`sph2xyz`](../p-x/sph2xyz.md) · [`xy2pol`](../p-x/xy2pol.md) · [`xyz2cyl`](../p-x/xyz2cyl.md) · [`xyz2sph`](../p-x/xyz2sph.md)
<!-- END GENERATED -->

Converts cylindrical `(r, theta, z)` (radians) to Cartesian `[x, y, z]`.

## Details

- Formulas: `x = r·cos(theta)`, `y = r·sin(theta)`, `z` passes through unchanged.
- Accepts scalar arguments `(r, theta, z)`, one 3-element vector `[r, theta, z]`, or an array of such vectors (batch form returns an array of tuples).
- A `Float64Array` of length 3 is accepted; wrong lengths throw `RangeError`, non-numeric scalars throw `TypeError`.
- A NaN radius or angle yields `[NaN, NaN, z]` rather than an error.

## Examples

### Basic Examples

```ts
cyl2xyz(3, 0, 7); // => [3, 0, 7]
```

### Scope

```ts
cyl2xyz([2, Math.PI / 2, 1]); // => [1.2246467991473532e-16, 2, 1]
```

### Possible Issues

- Angles are radians: passing degrees needs a `(v * Math.PI) / 180` conversion first.

## See Also

[`xyz2cyl`](../p-x/xyz2cyl.md) inverts the conversion; [`sph2xyz`](../p-x/sph2xyz.md) and [`coordinateTransform`](coordinateTransform.md) cover the other systems.
