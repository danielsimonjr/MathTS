# quaternionRotate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionRotate(a: number[], b: number[]): number[]
quaternionRotate(a: VectorMatrix, b: Vec3 | VectorMatrix): OutputMatrix
quaternionRotate(a: Quat, b: VectorMatrix): OutputMatrix
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionExp`](quaternionExp.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionMultiply`](quaternionMultiply.md)
<!-- END GENERATED -->

Rotates a 3-vector by a quaternion: `q · [0, v] · q⁻¹`.

## Details

- The rotation is active; a positive angle turns counter-clockwise seen from the axis tip (right-hand rule).
- The quaternion is read as the rotation of its unit form, so any finite non-zero magnitude works; zero or non-finite inputs throw.
- `q` and `−q` give the same rotation.

## Examples

### Basic Examples

```ts
quaternionRotate([Math.SQRT1_2, 0, 0, Math.SQRT1_2], [1, 0, 0]); // => [0, 1.0000000000000002, 0]
```

The 90°-about-`z` quaternion rotates `+x` onto `+y`.

### Properties and Relations

```ts
const qz = quaternionFromAxisAngle([0, 0, 1], Math.PI / 2);
quaternionRotate(qz, [1, 0, 0]); // => [0, 1.0000000000000002, 0]
vec3Length(quaternionRotate(qz, [3, 0, 0])); // => 3
```

Rotation preserves length.

## See Also

[`quatRotate`](<../../(root)/l-v/quatRotate.md>) (root category) is the in-place kernel form; [`rotateVector3D`](../../shapes/p-x/rotateVector3D.md) (shapes) is the axis-angle form.
