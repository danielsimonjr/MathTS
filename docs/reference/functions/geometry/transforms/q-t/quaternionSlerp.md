# quaternionSlerp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionSlerp(a: number[], b: number[], t: number): number[]
quaternionSlerp(a: VectorMatrix, b: Quat | VectorMatrix, t: number): OutputMatrix
quaternionSlerp(a: Quat, b: VectorMatrix, t: number): OutputMatrix
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionExp`](quaternionExp.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionMultiply`](quaternionMultiply.md)
<!-- END GENERATED -->

Spherical linear interpolation between two rotations, `t ∈ [0, 1]`.

## Details

- Both inputs are normalized first, so the result is a unit quaternion; magnitudes carry no rotation information.
- The function takes the shortest arc: a negative dot product negates `q2` first (since `q` and `−q` are one rotation).
- Nearly parallel inputs (`dot > 0.9995`, less than about 2° apart) interpolate linearly then normalize, where the slerp formula would lose digits.
- Zero-magnitude inputs throw.

## Examples

### Basic Examples

```ts
quaternionSlerp([1, 0, 0, 0], [0, 1, 0, 0], 0); // => [1, 0, 0, 0]
quaternionSlerp([1, 0, 0, 0], [0, 1, 0, 0], 1); // => [6.123233995736766e-17, 1, 0, 0]
```

### Scope

```ts
quaternionSlerp([1, 0, 0, 0], [0, 1, 0, 0], 0.5); // => [0.7071067811865476, 0.7071067811865475, 0, 0]
```

At `t = 0.5` the interpolation lands halfway along the 180° arc.

## See Also

[`slerp`](slerp.md) interpolates directions instead of rotations; [`quaternionNormalize`](quaternionNormalize.md) unit-forms before composition.
