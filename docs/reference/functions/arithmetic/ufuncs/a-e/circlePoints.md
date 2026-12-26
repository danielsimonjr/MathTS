# circlePoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
circlePoints(n: number, options?: CirclePointsOptions): [number, number][]
```

**See Also:** [`angleBisector`](angleBisector.md) · [`anglePath`](anglePath.md) · [`anglePath3D`](anglePath3D.md) · [`angleVector`](angleVector.md) · [`dihedralAngle`](dihedralAngle.md) · [`eulerMatrix`](eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md) · [`fromSphericalCoordinates`](../f-n/fromSphericalCoordinates.md)
<!-- END GENERATED -->

Generate equally spaced points on a circle.

## Details

- `circlePoints(n)` returns `n` points on the unit circle.
- The default start angle `-pi/2 + pi/n` places regular polygons on a horizontal base, as in Mathematica.
- The options are `radius`, `startAngle`, and `center`; `n` must be a non-negative integer.

## Examples

### Basic Examples

```ts
circlePoints(4, { startAngle: 0 }); // => [[1, 0], [0, 1], [-1, 0], [0, -1]]
```

### Scope

```ts
circlePoints(4, { radius: 2, startAngle: 0, center: [1, -1] }); // => [[3, -1], [1.0000000000000002, 1], [-1, -0.9999999999999998], [0.9999999999999997, -3]]
```

### Properties and Relations

```ts
circlePoints(0); // => []
```

## See Also

[`angleVector`](angleVector.md), [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md), and `polygon`.
