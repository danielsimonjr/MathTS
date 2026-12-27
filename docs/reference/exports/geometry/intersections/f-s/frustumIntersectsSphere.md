# frustumIntersectsSphere

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/intersections/frustum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/intersections/frustum.ts)

**Surfaces:** functions export

**Usage**

```ts
frustumIntersectsSphere(planes: KernelInput, center: KernelInput, radius: number, planesOff?: number, cOff?: number): boolean
```

**See Also:** [`frustumContainsPoint`](frustumContainsPoint.md) · [`frustumFromMatrix`](frustumFromMatrix.md) · [`frustumIntersectsAabb`](frustumIntersectsAabb.md)
<!-- END GENERATED -->

Sphere-vs-frustum overlap test over the six planes.

## Details

- `frustumIntersectsSphere(planes, center, radius)` returns `false` only when the sphere lies wholly behind one plane (tested with the `− radius` margin), otherwise `true` — a conservative overlap test with false positives, no false negatives.
- The `planes` come from `frustumFromMatrix` (24 numbers, unit inward normals, radius in the plane-distance units).
- A NaN center or radius behaves like the all-inside case and gives `true`; infinite components follow the IEEE comparison result.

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
frustumIntersectsSphere(planes, [0, 0, -5], 4); // => true
frustumIntersectsSphere(planes, [0, 0, 100], 1); // => false
```

## See Also

[`frustumContainsPoint`](frustumContainsPoint.md) tests a single point; [`frustumIntersectsAabb`](frustumIntersectsAabb.md) is the box counterpart.
