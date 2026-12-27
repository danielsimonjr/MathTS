# quaternionExp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionExp(q: Quat): number[]
quaternionExp(a: VectorMatrix): OutputMatrix
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionMultiply`](quaternionMultiply.md) · [`quaternionNormalize`](quaternionNormalize.md)
<!-- END GENERATED -->

Quaternion exponential: `exp(q) = e^w · (cos|v|, sin|v|·v/|v|)`.

## Details

- The function is the inverse of `quaternionLog`; for a pure quaternion (`w = 0`) the result is a unit quaternion.
- A zero vector part returns `(e^w, 0, 0, 0)`.
- The zero-magnitude input `[0, 0, 0, 0]` gives `[1, 0, 0, 0]` — no throw here, unlike the rotation-takers.

## Examples

### Basic Examples

```ts
quaternionExp([0, 0, 0, 0]); // => [1, 0, 0, 0]
```

### Scope

```ts
quaternionExp([0, 0, 0, Math.PI / 4]); // => [0.7071067811865476, 0, 0, 0.7071067811865475]
```

The exponential of the log of a 45°-about-`z` quaternion is that quaternion:

```ts
const qz = quaternionFromAxisAngle([0, 0, 1], Math.PI / 2);
quaternionExp(quaternionLog(qz)); // => [0.7071067811865476, 0, 0, 0.7071067811865475]
```

The round trip through log and exp is exact for this unit quaternion (the logged half-angle is 45°).

## See Also

[`quaternionLog`](quaternionLog.md) is the inverse map; [`quaternionPow`](quaternionPow.md) composes the two.
