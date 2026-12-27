# quaternionInverse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionInverse(q: Quat): number[]
quaternionInverse(a: VectorMatrix): OutputMatrix
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionExp`](quaternionExp.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionMultiply`](quaternionMultiply.md) · [`quaternionNormalize`](quaternionNormalize.md)
<!-- END GENERATED -->

Multiplicative inverse of a quaternion: `conj(q) / |q|²`.

## Details

- For unit quaternions the inverse equals the conjugate; generally it undoes the rotation and the scale.
- The division happens as two divisions by `|q|` (not one by `|q|²`) so the square cannot overflow or underflow.
- The zero quaternion throws.

## Examples

### Basic Examples

```ts
quaternionInverse([0, 1, 0, 0]); // => [0, -1, 0, 0]
```

### Scope

```ts
quaternionInverse([Math.SQRT1_2, 0, 0, Math.SQRT1_2]); // => [0.7071067811865476, 0, 0, -0.7071067811865476]
```

For this unit quaternion the inverse is exactly the conjugate.

### Properties and Relations

For non-unit inputs the scale changes as well as the sign of the vector part. Multiplying by the inverse restores the identity.

```ts
const q = [0, 2, 0, 0];
const inverse = quaternionInverse(q);
inverse; // => [0, -0.5, 0, 0]
quaternionMultiply(q, inverse); // => [1, 0, 0, 0]
```

## See Also

[`quaternionNormalize`](quaternionNormalize.md) and [`quaternionConjugate`](quaternionConjugate.md) compose into the same arithmetic for unit inputs; [`quatConjugate`](<../../(root)/l-v/quatConjugate.md>) (root category) is the out-first kernel form.
