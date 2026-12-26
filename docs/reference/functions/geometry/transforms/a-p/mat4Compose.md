# mat4Compose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/mat4.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/mat4.ts)

**Surfaces:** functions export

**Usage**

```ts
mat4Compose<T extends KernelOutput>(out: T, position: KernelInput, rotation: KernelInput, scale: KernelInput, outOff?: number, pOff?: number, rOff?: number, sOff?: number): T
```

**See Also:** [`mat3ToQuat`](mat3ToQuat.md) · [`mat4Decompose`](mat4Decompose.md) · [`mat4Determinant`](mat4Determinant.md) · [`mat4Invert`](mat4Invert.md) · [`mat4LookAt`](mat4LookAt.md) · [`mat4Multiply`](mat4Multiply.md) · [`mat4Orthographic`](mat4Orthographic.md) · [`mat4Perspective`](mat4Perspective.md)
<!-- END GENERATED -->

Builds one 4x4 transform from position, quaternion and scale (column-major).

## Details

- `out[i]` columns: the rotation of the unit quaternion `rotation` is scaled by `scale`, then the translation `position` is placed in the last column (`out[12..14]`).
- Column-major: `m[column·4 + row]`, matching threeJS/fourJS; reads all inputs before it writes, so `out` may be an input.
- Quaternion reading accepts any finite non-zero magnitude (the unit form is what acts); the kernel does not allocate and does not throw.
- The inverse operation is `mat4Decompose`.

## Examples

### Basic Examples

```ts
const m = mat4Compose(
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 2, 3],
  [1, 0, 0, 0],
  [2, 2, 2]
);
m; // => [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 1, 2, 3, 1]
```

## See Also

[`mat4Decompose`](mat4Decompose.md) splits a matrix back into position, quaternion and scale; [`mat4Multiply`](mat4Multiply.md) composes two matrices.
