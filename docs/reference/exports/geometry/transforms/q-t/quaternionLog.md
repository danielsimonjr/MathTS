# quaternionLog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionLog(q: Quat): number[]
quaternionLog(a: VectorMatrix): OutputMatrix
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionExp`](quaternionExp.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionMultiply`](quaternionMultiply.md) · [`quaternionNormalize`](quaternionNormalize.md)
<!-- END GENERATED -->

Quaternion logarithm: `log(q) = (ln|q|, θ·û)` with `θ = atan2(|v|, w)`.

## Details

- For a unit quaternion the scalar part is `0` and `θ` is half the rotation angle about the axis `û`.
- A quaternion with an exactly zero vector part has no axis: the result is `(ln|w|, 0, 0, 0)`.
- A negative `w` maps to the logarithm of the same rotation (`q` and `−q` are one rotation); a small vector part with negative `w` gives a vector part of length near `π`.
- The zero quaternion throws.

## Examples

### Basic Examples

```ts
quaternionLog([1, 0, 0, 0]); // => [0, 0, 0, 0]
```

The identity rotation logs to zero.

### Scope

```ts
const qz = quaternionFromAxisAngle([0, 0, 1], Math.PI / 2);
quaternionLog(qz); // => [0, 0, 0, 0.7853981633974483]
```

Half of the 90° rotation angle sits in the vector part.

## See Also

[`quaternionExp`](quaternionExp.md) inverts this function; [`quaternionPow`](quaternionPow.md) builds on both.
