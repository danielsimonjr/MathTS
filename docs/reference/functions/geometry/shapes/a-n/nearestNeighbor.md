# nearestNeighbor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/extended.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nearestNeighbor(pointsInput: NativeMatrixInput<number[][]>, query: ScientificVector): { point: number[]; index: i32; distance: f64; } | null
```

**See Also:** [`area`](area.md) · [`centroid`](centroid.md) · [`chebyshevDistance`](chebyshevDistance.md) · [`coordinateTransform`](coordinateTransform.md) · [`delaunayTriangulation`](delaunayTriangulation.md) · [`kdTree`](kdTree.md) · [`kdTreeNearest`](kdTreeNearest.md) · [`manhattanDistance`](manhattanDistance.md)
<!-- END GENERATED -->

One-shot nearest-neighbor search: builds a k-d tree and queries it.

## Details

- Combines `kdTree` build and `kdTreeNearest` query; with the tree already in hand, reuse it for repeated queries instead of rebuilding per call.
- Returns `{ point, index, distance }` (Euclidean, input index), or `null` for an empty point set.
- Accepts coordinates through the typed dispatch, so a vector object is fine as the query.

## Examples

### Basic Examples

```ts
nearestNeighbor(
  [
    [1, 2],
    [3, 4],
    [5, 6],
    [7, 8],
  ],
  [6.5, 7.5]
);
// => { point: [7, 8], index: 3, distance: 0.7071067811865476 }
```

### Scope

```ts
nearestNeighbor([[0, 0]], [1, 1]); // => { point: [0, 0], index: 0, distance: 1.4142135623730951 }
```

## See Also

[`kdTree`](kdTree.md) plus [`kdTreeNearest`](kdTreeNearest.md) split the two steps; [`kdTreeKNN`](../../hulls-tessellation/a-v/kdTreeKNN.md) (hulls-tessellation) returns several neighbors.
