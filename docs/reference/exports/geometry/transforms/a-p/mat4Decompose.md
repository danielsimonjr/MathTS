# mat4Decompose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/mat4.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/mat4.ts)

**Surfaces:** functions export

**Usage**

```ts
mat4Decompose(outPosition: KernelOutput, outRotation: KernelOutput, outScale: KernelOutput, m: KernelInput, posOff?: number, rotOff?: number, scaleOff?: number, mOff?: number): void
```

**See Also:** [`mat3ToQuat`](mat3ToQuat.md) · [`mat4Compose`](mat4Compose.md) · [`mat4Determinant`](mat4Determinant.md) · [`mat4Invert`](mat4Invert.md) · [`mat4LookAt`](mat4LookAt.md) · [`mat4Multiply`](mat4Multiply.md) · [`mat4Orthographic`](mat4Orthographic.md) · [`mat4Perspective`](mat4Perspective.md)
<!-- END GENERATED -->

Splits a 4x4 matrix into position, quaternion and scale (column-major).

## Details

- Writes `position` (3 cells at `posOff`), `rotation` (a `[w, x, y, z]` quaternion at `rotOff`) and `scale` (3 cells at `scaleOff`); no `out` return value.
- The rotation comes from the Shepperd branch selection over the trace and the three diagonal cells, so no division by a small number happens.
- Column-major; every input is read before any write, so the input array can double as an output.
- The inverse operation is `mat4Compose`.

## Examples

### Basic Examples

```ts
const pos = [0, 0, 0];
const rot = [0, 0, 0, 0];
const scale = [0, 0, 0];
mat4Decompose(
  pos,
  rot,
  scale,
  mat4Compose([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 2, 3], [1, 0, 0, 0], [2, 2, 2])
);
pos; // => [1, 2, 3]
scale; // => [2, 2, 2]
rot; // => [1, 0, 0, 0]
```

## See Also

[`mat4Compose`](mat4Compose.md) is the inverse operation; [`mat3ToQuat`](mat3ToQuat.md) extracts only the quaternion from a 3x3.
