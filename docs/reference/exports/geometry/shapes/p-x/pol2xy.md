# pol2xy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/coordinates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/coordinates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pol2xy(r: number, theta: number): Coord2Tuple
pol2xy(point: readonly [number, number] | Float64Array): Coord2Tuple
pol2xy(points: ReadonlyArray<Coord2Input>): Coord2Tuple[]
pol2xy(point: readonly number[]): Coord2Tuple
```

**See Also:** [`cyl2xyz`](../a-n/cyl2xyz.md) · [`sph2xyz`](sph2xyz.md) · [`xy2pol`](xy2pol.md) · [`xyz2cyl`](xyz2cyl.md) · [`xyz2sph`](xyz2sph.md)
<!-- END GENERATED -->

Converts 2-D polar `(r, theta)` (radians) to Cartesian `[x, y]`.

## Details

- Formulas: `x = r·cos(theta)`, `y = r·sin(theta)`.
- Accepts scalar arguments `(r, theta)`, one 2-element vector `[r, theta]`, or an array of such vectors (batch form returns an array of tuples); empty input arrays return `[]`.
- A `Float64Array` of length 2 is accepted; wrong lengths throw `RangeError`, non-numeric scalars throw `TypeError`.
- A NaN radius or angle yields `[NaN, NaN]` rather than an error.

## Examples

### Basic Examples

```ts
pol2xy(2, Math.PI / 2); // => [1.2246467991473532e-16, 2]
```

### Scope

```ts
pol2xy([1, Math.PI / 4]); // => [0.7071067811865476, 0.7071067811865475]
pol2xy([
  [0, 0],
  [1, Math.PI / 2],
]); // => [[0, 0], [6.123233995736766e-17, 1]]
```

### Properties and Relations

`xy2pol` inverts the up to floating-point error at the axes:

```ts
xy2pol([1.2246467991473532e-16, 2]); // => [2, 1.5707963267948966]
```

## See Also

[`xy2pol`](xy2pol.md) inverts the conversion; [`cyl2xyz`](../a-n/cyl2xyz.md) extends polar to 3-D.
