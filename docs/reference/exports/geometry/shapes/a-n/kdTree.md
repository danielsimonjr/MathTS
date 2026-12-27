# kdTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/extended.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
kdTree(pointsInput: NativeMatrixInput<number[][]>): KDTreeNode | null
```

**See Also:** [`area`](area.md) · [`centroid`](centroid.md) · [`chebyshevDistance`](chebyshevDistance.md) · [`coordinateTransform`](coordinateTransform.md) · [`delaunayTriangulation`](delaunayTriangulation.md) · [`kdTreeNearest`](kdTreeNearest.md) · [`manhattanDistance`](manhattanDistance.md) · [`minkowskiDistance`](minkowskiDistance.md)
<!-- END GENERATED -->

Builds a k-d tree over a point set for spatial queries.

## Details

- Returns the root `KDTreeNode` (`{ point, index, left, right, axis }`), or `null` for an empty set.
- The splitting axis cycles dimension by dimension (`axis = depth % dim`); the leaf median point carries the original input index.
- The build sorts at every recursion level, so construction is `O(n log² n)`; balance is guaranteed by median splitting.
- Queries on the tree use `kdTreeNearest` or the one-shot `nearestNeighbor`.

## Examples

### Basic Examples

```ts
const root = kdTree([
  [1, 2],
  [3, 4],
  [5, 6],
  [7, 8],
]);
root.point; // => [5, 6]
root.index; // => 2
root.axis; // => 0
```

### Properties and Relations

`nearestNeighbor` wraps build plus query in one call:

```ts
const root = kdTree([
  [1, 2],
  [3, 4],
  [5, 6],
  [7, 8],
]);
kdTreeNearest(root, [6.5, 7.5]).index; // => 3
```

## See Also

[`kdTreeNearest`](kdTreeNearest.md) queries the tree; [`kdTreeKNN`](../../hulls-tessellation/a-v/kdTreeKNN.md) (hulls-tessellation) returns the k nearest; [`nearestNeighbor`](nearestNeighbor.md) is the one-shot form.
