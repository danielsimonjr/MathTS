# mat4Orthographic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/mat4.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/mat4.ts)

**Surfaces:** functions export

**Usage**

```ts
mat4Orthographic<T extends KernelOutput>(out: T, left: number, right: number, bottom: number, top: number, near: number, far: number, depthRange?: Mat4DepthRange, outOff?: number): T
```

**See Also:** [`mat3ToQuat`](mat3ToQuat.md) · [`mat4Compose`](mat4Compose.md) · [`mat4Decompose`](mat4Decompose.md) · [`mat4Determinant`](mat4Determinant.md) · [`mat4Invert`](mat4Invert.md) · [`mat4LookAt`](mat4LookAt.md) · [`mat4Multiply`](mat4Multiply.md) · [`mat4Perspective`](mat4Perspective.md)
<!-- END GENERATED -->

Orthographic projection matrix in place (column-major).

## Details

- Maps the box `[left, right] × [bottom, top] × [near, far]` into the clip volume; `depthRange` is `'negative-one-to-one'` (WebGL, the default) or `'zero-to-one'`.
- Column-major 16-cell arrays; the diagonal carries `2/width` and `2/height`.
- No allocation and no throw; zero-width or zero-height boxes map without warning.

## Examples

### Basic Examples

```ts
const o = mat4Orthographic([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], -1, 1, -1, 1, 1, 10);
o; // => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -0.2222222222222222, 0, 0, 0, -1.2222222222222223, 1]
```

## See Also

[`mat4Perspective`](mat4Perspective.md) is the perspective counterpart; [`mat4LookAt`](mat4LookAt.md) positions the camera first.
