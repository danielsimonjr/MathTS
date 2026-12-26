# closestPair

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/curves.ts)

**Surfaces:** functions export

**Usage**

```ts
closestPair(points: readonly Pt[]): { i: number; j: number; distance: number; }
```

**See Also:** [`arcLength`](arcLength.md) · [`catmullRom`](catmullRom.md) · [`curvature`](curvature.md) · [`douglasPeucker`](douglasPeucker.md) · [`frechetDistance`](frechetDistance.md) · [`hausdorffDistance`](hausdorffDistance.md) · [`minimumEnclosingCircle`](minimumEnclosingCircle.md)
<!-- END GENERATED -->

Closest pair among a 2-D point set.

## Details

- `closestPair(points)` returns `{ i, j, distance }` — the indices of the two nearest points and their Euclidean distance.
- Fewer than two points (or a non-array) throw.
- The index-based divide-and-conquer keeps the input order; the returned `i` and `j` point into the original array.

## Examples

### Basic Examples

```ts
closestPair([
  [0, 0],
  [3, 4],
  [0.1, 0],
]); // => { i: 0, j: 2, distance: 0.1 }
```

## See Also

[`kdTreeKNN`](../../hulls-tessellation/a-v/kdTreeKNN.md) (hulls-tessellation) generalizes to the k nearest with a query point; [`nearestNeighbor`](../../shapes/a-n/nearestNeighbor.md) (shapes) wraps the tree-based search.
