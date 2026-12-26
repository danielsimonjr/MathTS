# quatRotate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
quatRotate(out: Out, q: In, v: In, outOff?: number, qOff?: number, vOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Rotates a 3-vector by a quaternion, in place.

## Details

- `q` is `[w, x, y, z]` in Hamilton order; the kernel normalizes `q` first (one square root, four divisions per call), so an unnormalized input still gives a pure rotation.
- Writes the rotated vector at `outOff`; `out` can be the same array as `v`.
- The kernel uses the quaternion sandwich `q · (0, v) · q⁻¹` implemented algebraically, with no trigonometry and no matrix conversion.

## Examples

### Basic Examples

```ts
const qz = [Math.SQRT1_2, 0, 0, Math.SQRT1_2]; // unit quaternion: 90° about z
quatRotate([0, 0, 0], qz, [1, 0, 0]); // => [0, 1.0000000000000002, 0]
```

### Scope

```ts
// identity rotation
quatRotate([0, 0, 0], [1, 0, 0, 0], [1, 2, 3]); // => [1, 2, 3]
```

The identity quaternion is `[1, 0, 0, 0]`; an unnormalized scale of it (for example `[2, 0, 0, 0]`) rotates just the same because the kernel normalizes first.

### Properties and Relations

Rotation preserves length:

```ts
const qz = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
vec3Length(quatRotate([0, 0, 0], qz, [1, 0, 0])); // => 1.0000000000000002
```

### Possible Issues

- A zero quaternion has no rotation axis; normalization divides by zero and the result is NaN.

## See Also

[`quatMultiply`](quatMultiply.md) composes rotations; [`quatIntegrate`](quatIntegrate.md) steps one over time; [`quaternionRotate`](../../transforms/q-t/quaternionRotate.md) in `transforms` is the plain-function counterpart.
