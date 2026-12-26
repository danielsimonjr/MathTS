# quaternionFromRotationMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionFromRotationMatrix(m: readonly (readonly number[])[]): number[]
quaternionFromRotationMatrix(m: VectorMatrix): OutputMatrix
quaternionFromRotationMatrix(m: NativeMatrixInput<readonly (readonly number[])[]>): number[] | OutputMatrix
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionExp`](quaternionExp.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionMultiply`](quaternionMultiply.md) · [`quaternionNormalize`](quaternionNormalize.md)
<!-- END GENERATED -->

Unit quaternion of a 3x3 rotation matrix (row-major nest).

## Details

- Uses Shepperd's method: the largest of the trace and the three diagonal elements selects the component computed first, so no division by a small number happens.
- The function does not examine the matrix for orthogonality, but it requires a 3x3, finite matrix — anything else throws.
- Two quaternions encode one rotation; the branch picks one, and a matrix input gets a matrix-shaped result back.
- Returns the row-major nested form; `mat3ToQuat` reads the column-major flat kernels instead.

## Examples

### Basic Examples

```ts
quaternionFromRotationMatrix([
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]); // => [1, 0, 0, 0]
```

### Scope

```ts
const rz90 = quaternionToRotationMatrix([Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
quaternionFromRotationMatrix(rz90); // => [0.7071067811865476, 0, 0, 0.7071067811865475]
```

## See Also

[`quaternionToRotationMatrix`](quaternionToRotationMatrix.md) inverts the conversion; [`mat3ToQuat`](../a-p/mat3ToQuat.md) is the kernel form over column-major arrays.
