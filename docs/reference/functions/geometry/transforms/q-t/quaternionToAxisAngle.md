# quaternionToAxisAngle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionToAxisAngle(q: Quat | VectorMatrix) => ReturnType<typeof axisAngleValue>
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionExp`](quaternionExp.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionMultiply`](quaternionMultiply.md)
<!-- END GENERATED -->

Axis and rotation angle of a quaternion.

## Details

- Returns `{ axis, angle }` with a **unit** axis and `angle ∈ [0, π]`; the function is the inverse of `quaternionFromAxisAngle`.
- `q` and `−q` give the same result: the sign that makes `w` positive is chosen (at `w = 0`, the sign making the first non-zero axis component positive).
- A rotation by angle `0` has no axis: the result is the axis `[1, 0, 0]`.
- The zero quaternion throws; a matrix input gets a matrix-shaped result back.

## Examples

### Basic Examples

```ts
const qz = quaternionFromAxisAngle([0, 0, 1], Math.PI / 2);
quaternionToAxisAngle(qz); // => { axis: [0, 0, 1], angle: 1.5707963267948966 }
```

### Scope

```ts
quaternionToAxisAngle([1, 0, 0, 0]); // => { axis: [1, 0, 0], angle: 0 }
```

## See Also

[`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) inverts the conversion; [`rollPitchYawAngles`](rollPitchYawAngles.md) and [`quaternionToEuler`](quaternionToEuler.md) give angle triples instead.
