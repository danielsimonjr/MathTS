# anglePath

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
anglePath(steps: readonly (number | readonly [number, number])[], options?: AnglePathOptions): [number, number][]
```

**See Also:** [`angleBisector`](angleBisector.md) · [`anglePath3D`](anglePath3D.md) · [`angleVector`](angleVector.md) · [`circlePoints`](circlePoints.md) · [`dihedralAngle`](dihedralAngle.md) · [`eulerMatrix`](eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md) · [`fromSphericalCoordinates`](../f-n/fromSphericalCoordinates.md)
<!-- END GENERATED -->

Generate a 2-D turtle path from step lengths and relative turns.

## Details

- Each step is a turn angle `dtheta` with unit length, or a pair `[length, dtheta]`.
- The path starts at `options.origin` (default `[0, 0]`) with `options.initialAngle` (default `0`).
- The result contains `steps.length + 1` points, including the origin.

## Examples

### Basic Examples

```ts
anglePath([0, Math.PI / 2]); // => [[0, 0], [1, 0], [1, 1]]
```

### Scope

```ts
anglePath(
  [
    [1, 0],
    [1, Math.PI / 2],
  ],
  { origin: [2, 3] }
); // => [[2, 3], [3, 3], [3, 4]]
```

### Properties and Relations

```ts
anglePath([0, Math.PI / 2, Math.PI / 2, Math.PI / 2]).length; // => 5
```

## See Also

[`anglePath3D`](anglePath3D.md), [`angleVector`](angleVector.md), and [`angle`](angle.md).
