# rollPitchYawAngles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/mirror-shear-rescale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/mirror-shear-rescale.ts)

**Surfaces:** functions export

**Usage**

```ts
rollPitchYawAngles(matrix: readonly (readonly number[])[], axes?: readonly [1 | 2 | 3, 1 | 2 | 3, 1 | 2 | 3]): [number, number, number]
```

**See Also:** [`ReflectionTransform`](ReflectionTransform.md) · [`RescalingTransform`](RescalingTransform.md) · [`ShearingTransform`](ShearingTransform.md)
<!-- END GENERATED -->

Roll, pitch and yaw angles of a 3x3 rotation matrix.

## Details

- `rollPitchYawAngles(m, axes?)` with default `axes = [1, 2, 3]` returns `[alpha, beta, gamma]` satisfying `m = R_c(gamma)·R_b(beta)·R_a(alpha)` — fixed-axis rotations, first about `a`, then `b`, then `c`.
- The matrix is validated: off-orthogonality or a negative determinant throws `the matrix is not a rotation`.
- In gimbal lock the split between the outer angles is not unique and one solution is returned.
- Matches Mathematica `RollPitchYawAngles`; the axis order is `[a, b, c]` for the rotation sequence.

## Examples

### Basic Examples

```ts
const rz90 = quaternionToRotationMatrix([Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
rollPitchYawAngles(rz90); // => [0, 0, 1.5707963267948963]
```

### Scope

```ts
rollPitchYawAngles([
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]); // => [0, 0, 0]
```

## See Also

[`quaternionToEuler`](quaternionToEuler.md) extracts body-fixed ZYX angles; [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) recovers a quaternion.
