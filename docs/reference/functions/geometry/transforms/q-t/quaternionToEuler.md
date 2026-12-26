# quaternionToEuler

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionToEuler(q: Quat): [number, number, number]
quaternionToEuler(a: VectorMatrix): OutputMatrix
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionExp`](quaternionExp.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionMultiply`](quaternionMultiply.md)
<!-- END GENERATED -->

ZYX intrinsic Euler angles `[roll, pitch, yaw]` of a quaternion, in radians.

## Details

- Reads the unit form of `q`, so any finite non-zero magnitude works; pitch stays in `[−π/2, π/2]`.
- At pitch ±90° (gimbal lock) only the sum or difference of roll and yaw is defined: the function returns roll `0` and puts the full turn in yaw, so the angles still rebuild the same rotation.
- The zero quaternion or a non-finite component throws.

## Examples

### Basic Examples

```ts
quaternionToEuler([1, 0, 0, 0]); // => [0, 0, 0]
```

### Scope

```ts
const qz = quaternionFromAxisAngle([0, 0, 1], Math.PI / 2);
quaternionToEuler(qz); // => [0, 0, 1.5707963267948963]
```

A pure `z` rotation reports its full angle in yaw.

## See Also

[`quaternionFromEuler`](quaternionFromEuler.md) inverts the conversion; [`rollPitchYawAngles`](rollPitchYawAngles.md) reads a matrix directly.
