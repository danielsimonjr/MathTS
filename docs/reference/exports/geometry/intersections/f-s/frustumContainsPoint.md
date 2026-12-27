# frustumContainsPoint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/intersections/frustum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/intersections/frustum.ts)

**Surfaces:** functions export

**Usage**

```ts
frustumContainsPoint(planes: KernelInput, p: KernelInput, planesOff?: number, pOff?: number): boolean
```

**See Also:** [`frustumFromMatrix`](frustumFromMatrix.md) · [`frustumIntersectsAabb`](frustumIntersectsAabb.md) · [`frustumIntersectsSphere`](frustumIntersectsSphere.md)
<!-- END GENERATED -->

Point-in-frustum test over the six planes.

## Details

- `frustumContainsPoint(planes, p)` returns `false` when `n·p + d < 0` for any of the six planes (the point is behind one), otherwise `true`.
- The `planes` come from `frustumFromMatrix` (24 numbers, unit inward normals).
- A NaN component makes every plane comparison false, so a NaN point reports `true` — a known fourJS-parity behavior.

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
frustumContainsPoint(planes, [0, 0, -5]); // => true
frustumContainsPoint(planes, [0, 0, 5]); // => false
```

Behind the camera (`+z`) the point is outside the frustum.

## See Also

[`frustumIntersectsSphere`](frustumIntersectsSphere.md) and [`frustumIntersectsAabb`](frustumIntersectsAabb.md) test volumes; [`frustumFromMatrix`](frustumFromMatrix.md) builds the planes.
