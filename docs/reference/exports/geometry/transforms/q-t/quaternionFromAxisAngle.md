# quaternionFromAxisAngle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionFromAxisAngle(axis: Vec3, angle: number): number[]
quaternionFromAxisAngle(a: VectorMatrix, angle: number): OutputMatrix
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionExp`](quaternionExp.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionMultiply`](quaternionMultiply.md) · [`quaternionNormalize`](quaternionNormalize.md)
<!-- END GENERATED -->

Unit quaternion for a rotation of `angle` radians about `axis`.

## Details

- The axis does not need unit length (it is normalized internally); a zero or non-finite axis throws because it defines no rotation.
- Returns `[cos(angle/2), axis/|axis|·sin(angle/2)]` — the half-angle encoding.
- The right-hand rule sets the sign: a positive angle turns counter-clockwise seen from the axis tip toward the origin.

## Examples

### Basic Examples

```ts
quaternionFromAxisAngle([0, 0, 1], Math.PI / 2); // => [0.7071067811865476, 0, 0, 0.7071067811865475]
```

### Scope

```ts
quaternionFromAxisAngle([0, 0, 2], Math.PI / 2); // => [0.7071067811865476, 0, 0, 0.7071067811865475]
```

The axis length does not change the rotation.

## See Also

[`quaternionToAxisAngle`](quaternionToAxisAngle.md) inverts the conversion; [`quatRotate`](<../../(root)/l-v/quatRotate.md>) and [`quaternionRotate`](quaternionRotate.md) apply the result.
