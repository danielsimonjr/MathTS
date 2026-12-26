# anglePath3D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
anglePath3D(steps: readonly (readonly number[])[], options?: AnglePath3DOptions): [number, number, number][]
```

**See Also:** [`angleBisector`](angleBisector.md) · [`anglePath`](anglePath.md) · [`angleVector`](angleVector.md) · [`circlePoints`](circlePoints.md) · [`dihedralAngle`](dihedralAngle.md) · [`eulerMatrix`](eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md) · [`fromSphericalCoordinates`](../f-n/fromSphericalCoordinates.md)
<!-- END GENERATED -->

Generate a 3-D turtle path from Euler yaw-pitch-roll steps.

## Details

- Each step is `[yaw, pitch, roll]` for a unit step or `[length, yaw, pitch, roll]`.
- The local frame updates by `eulerMatrix([yaw, pitch, roll], [3, 2, 1])` and advances along the local x-axis.
- The result contains `steps.length + 1` points starting at `options.origin`.

## Examples

### Basic Examples

```ts
anglePath3D([
  [0, 0, 0],
  [0, 0, 0],
]); // => [[0, 0, 0], [1, 0, 0], [2, 0, 0]]
```

### Scope

```ts
anglePath3D([[2, 0, 0, 0]], { origin: [1, 1, 1] }); // => [[1, 1, 1], [3, 1, 1]]
```

### Properties and Relations

```ts
anglePath3D([[0, 0, 0]]).length; // => 2
```

## See Also

[`anglePath`](anglePath.md), [`eulerMatrix`](eulerMatrix.md), and [`rollPitchYawMatrix`](../p-s/rollPitchYawMatrix.md).
