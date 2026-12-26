# fromPolarCoordinates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
fromPolarCoordinates(coords: unknown): unknown
```

**See Also:** [`angleBisector`](../a-e/angleBisector.md) · [`anglePath`](../a-e/anglePath.md) · [`anglePath3D`](../a-e/anglePath3D.md) · [`angleVector`](../a-e/angleVector.md) · [`circlePoints`](../a-e/circlePoints.md) · [`dihedralAngle`](../a-e/dihedralAngle.md) · [`eulerMatrix`](../a-e/eulerMatrix.md) · [`fromSphericalCoordinates`](fromSphericalCoordinates.md)
<!-- END GENERATED -->

Convert polar coordinates `[r, theta]` to Cartesian coordinates `[x, y]`.

## Details

- `fromPolarCoordinates([r, theta])` returns `[r*cos(theta), r*sin(theta)]`.
- The input can be one point or an array/Matrix of points; the output keeps the same container form.
- Each point must be a 2-element numeric vector.

## Examples

### Basic Examples

```ts
fromPolarCoordinates([1, Math.PI / 2]); // => [6.123233995736766e-17, 1]
```

### Scope

```ts
fromPolarCoordinates([
  [1, 0],
  [1, Math.PI / 2],
]); // => [[1, 0], [6.123233995736766e-17, 1]]
```

### Properties and Relations

```ts
const p = fromPolarCoordinates([2, 1]);
toPolarCoordinates(p); // => [2, 1]
```

## See Also

[`toPolarCoordinates`](../t-v/toPolarCoordinates.md), [`fromSphericalCoordinates`](fromSphericalCoordinates.md), and [`angleVector`](../a-e/angleVector.md).
