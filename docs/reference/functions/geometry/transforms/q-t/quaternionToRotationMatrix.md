# quaternionToRotationMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionToRotationMatrix(q: Quat): number[][]
quaternionToRotationMatrix(q: VectorMatrix): OutputMatrix
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionExp`](quaternionExp.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionMultiply`](quaternionMultiply.md)
<!-- END GENERATED -->

3x3 rotation matrix (row-major nest) of a quaternion `[w, x, y, z]`.

## Details

- Returns the matrix that acts on column vectors `v' = R·v`; the quaternion is read as its unit form (any finite non-zero magnitude).
- The matrix is a nested 2-D array in row-major order; a matrix object input gets a matrix-shaped result back through the typed dispatch.
- The zero quaternion or a non-finite component throws.

## Examples

### Basic Examples

```ts
quaternionToRotationMatrix([Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
// => [[-2.220446049250313e-16, -1.0000000000000002, 0], [1.0000000000000002, -2.220446049250313e-16, 0], [0, 0, 1]]
```

### Scope

```ts
quaternionToRotationMatrix([1, 0, 0, 0]); // => [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
```

## See Also

[`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) inverts the conversion; [`mat3ToQuat`](../a-p/mat3ToQuat.md) (transform kernels) reads a column-major flat array instead.
