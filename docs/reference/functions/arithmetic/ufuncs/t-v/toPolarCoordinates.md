# toPolarCoordinates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
toPolarCoordinates(coords: unknown): unknown
```

**See Also:** [`angleBisector`](../a-e/angleBisector.md) · [`anglePath`](../a-e/anglePath.md) · [`anglePath3D`](../a-e/anglePath3D.md) · [`angleVector`](../a-e/angleVector.md) · [`circlePoints`](../a-e/circlePoints.md) · [`dihedralAngle`](../a-e/dihedralAngle.md) · [`eulerMatrix`](../a-e/eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md)
<!-- END GENERATED -->

Convert Cartesian coordinates `[x, y]` to polar coordinates `[r, theta]`.

## Details

- `toPolarCoordinates([x, y])` returns `[r, theta]` with `r = hypot(x, y)` and `theta = atan2(y, x)`.
- The angle lies in `(-pi, pi]`; the origin returns `[0, 0]`.
- The input can be one point or an array/Matrix of points.

## Examples

### Basic Examples

```ts
toPolarCoordinates([1, 1]); // => [1.4142135623730951, 0.7853981633974483]
toPolarCoordinates([0, 0]); // => [0, 0]
```

### Scope

```ts
toPolarCoordinates([
  [1, 0],
  [0, 2],
]); // => [[1, 0], [2, 1.5707963267948966]]
```

### Properties and Relations

```ts
const p = toPolarCoordinates([3, 4]);
[p[0], (p[1] * 180) / Math.PI]; // => [5, 53.13010235415598]
```

## See Also

[`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md), [`toSphericalCoordinates`](toSphericalCoordinates.md), and [`angle`](../a-e/angle.md).
