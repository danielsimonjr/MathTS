# segmentSegmentClosest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/intersections/intersect3d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/intersections/intersect3d.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
segmentSegmentClosest(p1Input: PointInput, p2Input: PointInput, q1Input: PointInput, q2Input: PointInput): SegmentClosestResult
```

**See Also:** [`rayPlaneIntersect`](rayPlaneIntersect.md) · [`rayTriangleIntersect`](rayTriangleIntersect.md)
<!-- END GENERATED -->

Closest points between two 3-D line segments.

## Details

- `segmentSegmentClosest(p1, p2, q1, q2)` returns `{ point1, point2, distance }` after Ericson's `ClosestPtSegmentSegment`; `distance` is `0` when the segments intersect.
- Degenerate segments (a single point) are handled: the kernel clamps the appropriate parameter to that point.
- Point-to-point distance for two degenerate segments is also supported.
- Parameters are clamped to `[0, 1]`, so the closest point never falls outside either segment.

## Examples

### Basic Examples

```ts
segmentSegmentClosest([0, 0, 0], [1, 1, 0], [0, 1, 0], [1, 0, 0]);
// => { point1: [0.5, 0.5, 0], point2: [0.5, 0.5, 0], distance: 0 }
```

The segments cross at `[0.5, 0.5, 0]`.

### Scope

```ts
segmentSegmentClosest([0, 0, 0], [2, 0, 0], [1, 1, 1], [1, 1, 5]);
// => { point1: [1, 0, 0], point2: [1, 1, 1], distance: 1.4142135623730951 }
```

## See Also

[`rayTriangleIntersect`](rayTriangleIntersect.md) and [`rayPlaneIntersect`](rayPlaneIntersect.md) test exact crossings; [`intersectSegments2D`](../../shapes/a-n/intersectSegments2D.md) (shapes) is the 2-D counterpart.
