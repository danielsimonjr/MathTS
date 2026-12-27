# mat3ToQuat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/mat4.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/mat4.ts)

**Surfaces:** functions export

**Usage**

```ts
mat3ToQuat<T extends KernelOutput>(out: T, m: KernelInput, outOff?: number, mOff?: number): T
```

**See Also:** [`mat4Compose`](mat4Compose.md) · [`mat4Decompose`](mat4Decompose.md) · [`mat4Determinant`](mat4Determinant.md) · [`mat4Invert`](mat4Invert.md) · [`mat4LookAt`](mat4LookAt.md) · [`mat4Multiply`](mat4Multiply.md) · [`mat4Orthographic`](mat4Orthographic.md) · [`mat4Perspective`](mat4Perspective.md)
<!-- END GENERATED -->

Quaternion `[w, x, y, z]` of a 3x3 column-major rotation matrix (Shepperd's method).

## Details

- The matrix is a nine-cell flat column-major array; the quaternion is written at `outOff`.
- The branch over the trace and the three diagonal cells is written out inline so V8 inlines it (a shared helper measured boxing: 61 GC entries per million calls).
- Two rotations share a quaternion up to sign; the branch picks one of the two, so `−q` and `q` of the same rotation need not agree.
- Non-finite or non-orthogonal matrices are not diagnosed.

## Examples

### Basic Examples

```ts
const rz90 = [0, -1, 0, 1, 0, 0, 0, 0, 1]; // 90° about z, column-major
mat3ToQuat([0, 0, 0, 0], rz90); // => [0.7071067811865476, 0, 0, -0.7071067811865475]
```

The returned `−q` form encodes the same 90° rotation as the positive quaternion.

## See Also

[`mat4Decompose`](mat4Decompose.md) uses the same branch logic over 4x4; [`quaternionToRotationMatrix`](../q-t/quaternionToRotationMatrix.md) (transforms) is the inverse conversion.
