# douglasPeucker

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/curves.ts)

**Surfaces:** functions export

**Usage**

```ts
douglasPeucker(points: readonly Pt[], epsilon: number): Pt[]
```

**See Also:** [`arcLength`](arcLength.md) · [`catmullRom`](catmullRom.md) · [`closestPair`](closestPair.md) · [`curvature`](curvature.md) · [`frechetDistance`](frechetDistance.md) · [`hausdorffDistance`](hausdorffDistance.md) · [`minimumEnclosingCircle`](minimumEnclosingCircle.md)
<!-- END GENERATED -->

Ramer–Douglas–Peucker simplification of a polyline.

## Details

- `douglasPeucker(points, epsilon)` keeps the first and last points and recurses, splitting at the vertex farthest from the segment; vertices farther than `epsilon` survive.
- Fewer than three points return a copy unchanged.
- The epsilon is the perpendicular-distance cutoff: smaller values keep more vertices.
- The result is a coordinate array preserving the input's vertex order.

## Examples

### Basic Examples

```ts
douglasPeucker(
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 4],
  ],
  0.1
); // => [[0, 0], [2, 0], [3, 4]]
```

The collinear interior point `[1, 0]` drops; `[2, 0]` stays until the recursion splits there.

### Scope

```ts
douglasPeucker(
  [
    [0, 0],
    [1, 1],
    [2, 0],
    [3, 0],
  ],
  0.9
); // => [[0, 0], [1, 1], [3, 0]]
```

A looser epsilon drops `[2, 0]` and keeps the bend at `[1, 1]`.

## See Also

[`arcLength`](arcLength.md) and [`curvature`](curvature.md) measure the curve the simplification approximates; [`frechetDistance`](frechetDistance.md) compares two polylines.
