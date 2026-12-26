# mat4Perspective

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/mat4.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/mat4.ts)

**Surfaces:** functions export

**Usage**

```ts
mat4Perspective<T extends KernelOutput>(out: T, fovY: number, aspect: number, near: number, far: number, depthRange?: Mat4DepthRange, outOff?: number): T
```

**See Also:** [`mat3ToQuat`](mat3ToQuat.md) · [`mat4Compose`](mat4Compose.md) · [`mat4Decompose`](mat4Decompose.md) · [`mat4Determinant`](mat4Determinant.md) · [`mat4Invert`](mat4Invert.md) · [`mat4LookAt`](mat4LookAt.md) · [`mat4Multiply`](mat4Multiply.md) · [`mat4Orthographic`](mat4Orthographic.md)
<!-- END GENERATED -->

Perspective projection matrix in place (column-major).

## Details

- `out[0] = focal / aspect` and `out[5] = focal` with `focal = 1 / tan(fovY / 2)`; the depth columns follow the `depthRange` convention.
- `depthRange` is `'negative-one-to-one'` (WebGL, the default) or `'zero-to-one'` (Vulkan/Metal), matching the clip-space depth convention.
- `near` and `far` are camera-space distances to the depth planes, positive; column-major.
- No allocation, no throw; a `fovY` of `±π` puts `1/tan` at infinity without diagnostics.

## Examples

### Basic Examples

```ts
const p = mat4Perspective([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], Math.PI / 4, 1, 1, 10);
p; // => [2.414213562373095, 0, 0, 0, 0, 2.414213562373095, 0, 0, 0, 0, -1.2222222222222223, -1, 0, 0, -2.2222222222222223, 0]
```

### Scope

```ts
const p01 = mat4Perspective(
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  Math.PI / 4,
  1,
  1,
  10,
  'zero-to-one'
);
p01; // => [2.414213562373095, 0, 0, 0, 0, 2.414213562373095, 0, 0, 0, 0, -1.1111111111111112, -1, 0, 0, -1.1111111111111112, 0]
```

The `'zero-to-one'` convention moves the depth mapping.

## See Also

[`mat4Orthographic`](mat4Orthographic.md) is the parallel projection; [`mat4LookAt`](mat4LookAt.md) gives the view matrix of a real camera.
