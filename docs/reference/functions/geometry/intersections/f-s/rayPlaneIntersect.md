# rayPlaneIntersect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/intersections/intersect3d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/intersections/intersect3d.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rayPlaneIntersect(originInput: PointInput, dirInput: PointInput, planePointInput: PointInput, planeNormalInput: PointInput): RayHit | null
```

**See Also:** [`rayTriangleIntersect`](rayTriangleIntersect.md) · [`segmentSegmentClosest`](segmentSegmentClosest.md)
<!-- END GENERATED -->

Ray↔plane intersection: hit point and ray parameter, or `null`.

## Details

- `rayPlaneIntersect(origin, dir, planePoint, planeNormal)` solves `t = (planePoint − origin)·n / (dir·n)`; the result is `{ point, t }` with `point = origin + t·dir`.
- A ray parallel to the plane (`|dir·n| < 1e-12`) returns `null`.
- No near/far clipping: a hit behind the origin (negative `t`) is still reported.
- Supply three coordinates per point or vector. The returned `point` is a plain array, including for vector matrix inputs.

## Examples

### Basic Examples

```ts
rayPlaneIntersect([0, 0, -1], [0, 0, 1], [0, 0, 0], [0, 0, 1]); // => { point: [0, 0, 0], t: 1 }
```

### Possible Issues

- A parallel ray returns `null` rather than a point at infinity:

```ts
rayPlaneIntersect([0, 0, -1], [1, 0, 0], [0, 0, 0], [0, 0, 1]); // => null
```

### Properties and Relations

The plane calculation reports signed parameters. Check `t >= 0` to restrict the intersection to the forward ray, as the triangle test does.

```ts
const origin = [0.25, 0.25, 1];
const direction = [0, 0, 2];
const hit = rayPlaneIntersect(origin, direction, [0, 0, 0], [0, 0, 1]);
hit.t; // => -0.5
rayTriangleIntersect(origin, direction, [0, 0, 0], [1, 0, 0], [0, 1, 0]); // => null
```

## See Also

[`rayTriangleIntersect`](rayTriangleIntersect.md) adds the triangle bounds; [`frustumFromMatrix`](frustumFromMatrix.md) extracts the six planes at once.
