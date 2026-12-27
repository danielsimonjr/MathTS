# frustumFromMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/intersections/frustum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/intersections/frustum.ts)

**Surfaces:** functions export

**Usage**

```ts
frustumFromMatrix<T extends KernelOutput>(planes: T, m: KernelInput, depthRange?: Mat4DepthRange, planesOff?: number, mOff?: number): T
```

**See Also:** [`frustumContainsPoint`](frustumContainsPoint.md) · [`frustumIntersectsAabb`](frustumIntersectsAabb.md) · [`frustumIntersectsSphere`](frustumIntersectsSphere.md)
<!-- END GENERATED -->

View-projection matrix as six frustum planes (Gribb-Hartmann extraction).

## Details

- Writes 24 numbers into `planes`, four per plane `(nx, ny, nz, d)` with **unit inward normals**, ordered left, right, bottom, top, near, far.
- The input `m` is a column-major view-projection matrix; `depthRange` follows the matrix (`'negative-one-to-one'` default, or `'zero-to-one'` for Vulkan/Metal-style depth).
- A degenerate plane (zero or non-finite normal length) is written as the everything-inside plane `(0, 0, 0, +Infinity)`.
- All 16 matrix cells are read before any plane is written, so `planes` may be the same array as `m`.

## Examples

### Basic Examples

```ts
const proj = mat4Perspective(
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  Math.PI / 4,
  1,
  1,
  10
);
const planes = frustumFromMatrix(
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  proj
);
Array.from(planes).slice(20); // => [0, 0, 1, 10]
```

The far plane `(0, 0, 1, 10)` rejects everything beyond 10 units in front of the camera.

## See Also

[`frustumContainsPoint`](frustumContainsPoint.md), [`frustumIntersectsSphere`](frustumIntersectsSphere.md) and [`frustumIntersectsAabb`](frustumIntersectsAabb.md) consume the planes.
