# kdTreeNearest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/extended.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
kdTreeNearest(root: KDTreeNode | null, target: number[]): { point: number[]; index: i32; distance: f64; } | null
```

**See Also:** [`area`](area.md) · [`centroid`](centroid.md) · [`chebyshevDistance`](chebyshevDistance.md) · [`coordinateTransform`](coordinateTransform.md) · [`delaunayTriangulation`](delaunayTriangulation.md) · [`kdTree`](kdTree.md) · [`manhattanDistance`](manhattanDistance.md) · [`minkowskiDistance`](minkowskiDistance.md)
<!-- END GENERATED -->

Nearest-neighbor query on a k-d tree.

## Details

- Traverses with the axis-distance pruning rule: the far side is searched only when `diff² < best` distance².
- Returns `{ point, index, distance }` where `distance` is the Euclidean distance and `index` the input index of the found point; `null` for an empty tree.
- Ties keep the first candidate found along the traversal, not a deterministic left-to-right order.

## Examples

### Basic Examples

```ts
const root = kdTree([
  [1, 2],
  [3, 4],
  [5, 6],
  [7, 8],
]);
kdTreeNearest(root, [6.5, 7.5]); // => { point: [7, 8], index: 3, distance: 0.7071067811865476 }
```

### Scope

```ts
kdTreeNearest(null, [0, 0]); // => null
```

## See Also

[`kdTree`](kdTree.md) builds the tree; [`nearestNeighbor`](nearestNeighbor.md) wraps both steps; [`kdTreeRadius`](../../hulls-tessellation/a-v/kdTreeRadius.md) (hulls-tessellation) finds all points within a radius.
