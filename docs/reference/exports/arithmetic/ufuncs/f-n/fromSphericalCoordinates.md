# fromSphericalCoordinates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
fromSphericalCoordinates(coords: unknown): unknown
```

**See Also:** [`angleBisector`](../a-e/angleBisector.md) · [`anglePath`](../a-e/anglePath.md) · [`anglePath3D`](../a-e/anglePath3D.md) · [`angleVector`](../a-e/angleVector.md) · [`circlePoints`](../a-e/circlePoints.md) · [`dihedralAngle`](../a-e/dihedralAngle.md) · [`eulerMatrix`](../a-e/eulerMatrix.md) · [`fromPolarCoordinates`](fromPolarCoordinates.md)
<!-- END GENERATED -->

Convert spherical coordinates `[r, theta, phi]` to Cartesian coordinates `[x, y, z]`.

## Details

- `theta` is the polar angle from the positive z-axis; `phi` is the azimuth from the positive x-axis.
- The conversion is `[r*sin(theta)*cos(phi), r*sin(theta)*sin(phi), r*cos(theta)]`.
- The input can be one point or an array/Matrix of 3-D points.

## Examples

### Basic Examples

```ts
fromSphericalCoordinates([1, Math.PI / 2, 0]); // => [1, 0, 6.123233995736766e-17]
```

### Scope

```ts
fromSphericalCoordinates([
  [1, 0, 0],
  [1, Math.PI, 0],
]); // => [[0, 0, 1], [1.2246467991473532e-16, 0, -1]]
```

### Properties and Relations

```ts
const p = fromSphericalCoordinates([2, 1, 0.5]);
toSphericalCoordinates(p); // => [2, 1, 0.5]
```

## See Also

[`toSphericalCoordinates`](../t-v/toSphericalCoordinates.md), [`fromPolarCoordinates`](fromPolarCoordinates.md), and `spherical`.
