# coordinateTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/extended.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
coordinateTransform(point: number[], from: "cartesian" | "polar" | "spherical" | "cylindrical", to: "cartesian" | "polar" | "spherical" | "cylindrical"): number[]
coordinateTransform(a: VectorMatrix, from: "cartesian" | "cylindrical" | "polar" | "spherical", to: "cartesian" | "cylindrical" | "polar" | "spherical"): OutputMatrix
```

**See Also:** [`area`](area.md) · [`centroid`](centroid.md) · [`chebyshevDistance`](chebyshevDistance.md) · [`delaunayTriangulation`](delaunayTriangulation.md) · [`kdTree`](kdTree.md) · [`kdTreeNearest`](kdTreeNearest.md) · [`manhattanDistance`](manhattanDistance.md) · [`minkowskiDistance`](minkowskiDistance.md)
<!-- END GENERATED -->

Converts between Cartesian, polar, spherical and cylindrical coordinate systems.

## Details

- `coordinateTransform(point, from, to)` converts `point` from system `from` to system `to`; every angle is in radians.
- The conversion routes through Cartesian internally, so any pair of the four systems is supported.
- The polar and spherical conventions match `xy2pol` and `xyz2sph`: spherical is `(rho, theta, phi)` with `phi` the polar angle from `+z`, cylindrical is `(r, theta, z)`.
- A 2-D result is returned for polar and for Cartesian points with `z = 0`; 3-D results keep three components.
- Unknown system names throw.

## Examples

### Basic Examples

```ts
coordinateTransform([1, 1], 'cartesian', 'polar'); // => [1.4142135623730951, 0.7853981633974483]
coordinateTransform([3, 0, 7], 'cartesian', 'cylindrical'); // => [3, 0, 7]
```

### Scope

```ts
coordinateTransform([2, 0, 0], 'cartesian', 'spherical'); // => [2, 0, 1.5707963267948966]
coordinateTransform([2, Math.PI / 2], 'polar', 'cartesian'); // => [1.2246467991473532e-16, 2]
```

## See Also

[`xy2pol`](../p-x/xy2pol.md), [`xyz2sph`](../p-x/xyz2sph.md), [`xyz2cyl`](../p-x/xyz2cyl.md), [`pol2xy`](../p-x/pol2xy.md), [`sph2xyz`](../p-x/sph2xyz.md), [`cyl2xyz`](cyl2xyz.md) are the single-pair converters.
