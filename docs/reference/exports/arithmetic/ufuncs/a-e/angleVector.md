# angleVector

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
angleVector(a: number | number[], b?: number | [number, number]): [number, number]
```

**See Also:** [`angleBisector`](angleBisector.md) · [`anglePath`](anglePath.md) · [`anglePath3D`](anglePath3D.md) · [`circlePoints`](circlePoints.md) · [`dihedralAngle`](dihedralAngle.md) · [`eulerMatrix`](eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md) · [`fromSphericalCoordinates`](../f-n/fromSphericalCoordinates.md)
<!-- END GENERATED -->

Construct a 2-D vector from an angle, radius, and optional base point.

## Details

- `angleVector(theta)` returns `[cos(theta), sin(theta)]`.
- `angleVector(r, theta)` scales the unit vector by `r`.
- `angleVector([x0, y0], theta)` and `angleVector([x0, y0], [r, theta])` offset the result from a base point.

## Examples

### Basic Examples

```ts
angleVector(Math.PI / 2); // => [6.123233995736766e-17, 1]
angleVector(2, 0); // => [2, 0]
```

### Scope

```ts
angleVector([1, 2], 0); // => [2, 2]
```

### Properties and Relations

```ts
angleVector([1, 2], [3, Math.PI / 2]); // => [1.0000000000000002, 5]
```

## See Also

[`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md), [`anglePath`](anglePath.md), and [`angle`](angle.md).
