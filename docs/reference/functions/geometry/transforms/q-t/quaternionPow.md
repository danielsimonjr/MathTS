# quaternionPow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionPow(q: Quat, t: number): number[]
quaternionPow(a: VectorMatrix, t: number): OutputMatrix
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionExp`](quaternionExp.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionMultiply`](quaternionMultiply.md)
<!-- END GENERATED -->

Quaternion power: `pow(q, t) = exp(t·log(q))`.

## Details

- For a unit quaternion the power scales the rotation angle by `t` about the same axis (`t = 1` is `q`, `t = 0` is the identity, `t = 2` doubles the rotation).
- Generally the result magnitude is `|q|^t`, so fractional powers on non-unit inputs interpolate the scale too.
- The zero quaternion throws (through `quaternionLog`).

## Examples

### Basic Examples

```ts
const qz = [0.70710678, 0, 0, 0.70710678];
quaternionPow(qz, 0.5); // => [0.9238795317361371, 0, 0, 0.38268343204401234]
```

Half the 90° rotation is the 45° rotation.

### Scope

```ts
const qz = [0.70710678, 0, 0, 0.70710678];
quaternionPow(qz, 0); // => [1, 0, 0, 0]
quaternionPow(qz, 2); // => [6.123233975186806e-17, 0, 0, 0.9999999966439368]
```

## See Also

[`quaternionLog`](quaternionLog.md) and [`quaternionExp`](quaternionExp.md) are the halves this composes; [`slerp`](slerp.md) interpolates between two quaternions instead of one.
