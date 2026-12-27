# toSphericalCoordinates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
toSphericalCoordinates(coords: unknown): unknown
```

**See Also:** [`angleBisector`](../a-e/angleBisector.md) · [`anglePath`](../a-e/anglePath.md) · [`anglePath3D`](../a-e/anglePath3D.md) · [`angleVector`](../a-e/angleVector.md) · [`circlePoints`](../a-e/circlePoints.md) · [`dihedralAngle`](../a-e/dihedralAngle.md) · [`eulerMatrix`](../a-e/eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md)
<!-- END GENERATED -->

Convert Cartesian coordinates `[x, y, z]` to spherical coordinates `[r, theta, phi]`.

## Details

- `r` is the 3-D magnitude; `theta` is in `[0, pi]` and `phi` is in `(-pi, pi]`.
- The origin returns `[0, 0, 0]`; a point on the z-axis returns `phi = 0`.
- The input can be one point or an array/Matrix of 3-D points.

## Examples

### Basic Examples

```ts
toSphericalCoordinates([0, 0, 5]); // => [5, 0, 0]
toSphericalCoordinates([1, 0, 0]); // => [1, 1.5707963267948966, 0]
```

### Scope

```ts
toSphericalCoordinates([
  [1, 0, 0],
  [0, 1, 0],
]); // => [[1, 1.5707963267948966, 0], [1, 1.5707963267948966, 1.5707963267948966]]
```

### Properties and Relations

```ts
toSphericalCoordinates([0, 0, 0]); // => [0, 0, 0]
```

## See Also

[`fromSphericalCoordinates`](../f-n/fromSphericalCoordinates.md), [`toPolarCoordinates`](toPolarCoordinates.md), and [`vectorAngle`](vectorAngle.md).
