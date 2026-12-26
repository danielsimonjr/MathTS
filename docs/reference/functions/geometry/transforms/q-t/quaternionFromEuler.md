# quaternionFromEuler

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionFromEuler(euler: readonly number[]): number[]
quaternionFromEuler(a: VectorMatrix): OutputMatrix
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionExp`](quaternionExp.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionMultiply`](quaternionMultiply.md) · [`quaternionNormalize`](quaternionNormalize.md)
<!-- END GENERATED -->

Unit quaternion for ZYX intrinsic Euler angles `[roll, pitch, yaw]` in radians.

## Details

- Builds `q = qz(yaw)·qy(pitch)·qx(roll)` — the aerospace yaw-pitch-roll sequence, the inverse of `quaternionToEuler`.
- All three angles must be finite; non-finite inputs throw.
- The result is a unit quaternion by construction, so no normalization is needed.

## Examples

### Basic Examples

```ts
quaternionFromEuler([0, 0, Math.PI / 2]); // => [0.7071067811865476, 0, 0, 0.7071067811865475]
```

### Properties and Relations

The round trip holds:

```ts
quaternionToEuler(quaternionFromEuler([0.1, 0.2, 0.3])); // => [0.1, 0.20000000000000004, 0.30000000000000004]
```

## See Also

[`quaternionToEuler`](quaternionToEuler.md) inverts the conversion; [`rollPitchYawAngles`](rollPitchYawAngles.md) reads fixed-axis angles from a matrix.
