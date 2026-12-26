# rayTriangleIntersect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/intersections/intersect3d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/intersections/intersect3d.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rayTriangleIntersect(originInput: PointInput, dirInput: PointInput, v0Input: PointInput, v1Input: PointInput, v2Input: PointInput): RayHit | null
```

**See Also:** [`rayPlaneIntersect`](rayPlaneIntersect.md) · [`segmentSegmentClosest`](segmentSegmentClosest.md)
<!-- END GENERATED -->

Ray↔triangle intersection by the Möller–Trumbore algorithm.

## Details

- `rayTriangleIntersect(origin, dir, v0, v1, v2)` returns `{ point, t }` or `null`.
- The `null` cases: ray parallel to the triangle's plane (`|det| < 1e-12`), barycentric rejection (`u < 0`, `v < 0`, `u + v > 1`), or a hit behind the origin (`t < 0`).
- The determinant tolerance applies only to the parallel test. Barycentric comparisons include the edges and vertices exactly, without a margin.
- Points and vectors are length-3 number arrays.

## Examples

### Basic Examples

```ts
rayTriangleIntersect([0.25, 0.25, -1], [0, 0, 1], [0, 0, 0], [1, 0, 0], [0, 1, 0]); // => { point: [0.25, 0.25, 0], t: 1 }
```

### Possible Issues

- A ray through a point outside the triangle returns `null`:

```ts
rayTriangleIntersect([2, 0.25, -1], [0, 0, 1], [0, 0, 0], [1, 0, 0], [0, 1, 0]); // => null
```

## See Also

[`rayPlaneIntersect`](rayPlaneIntersect.md) drops the triangle bounds; [`segmentSegmentClosest`](segmentSegmentClosest.md) handles segment pairs.
