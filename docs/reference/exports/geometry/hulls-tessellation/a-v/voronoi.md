# voronoi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/hulls-tessellation/voronoi.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/hulls-tessellation/voronoi.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
voronoi(pointsInput: NativeMatrixInput<number[][]>): VoronoiResult
```

<!-- END GENERATED -->

2-D Voronoi diagram as a structured result.

## Details

- `voronoi(points)` returns `{ vertices, simplices, regions }`: finite circumcenter vertices, the Delaunay simplices each vertex belongs to, and per-point region vertex lists.
- Regions are the raw circumcenter adjacency, **not** clipped to a box (unlike `voronoiDiagram` in shapes, which clips against bounds).
- Point indices in a region order by insertion, not by a walk around the cell.

## Examples

### Basic Examples

```ts
const v = voronoi([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
]);
v.vertices.length; // => 2
v.regions; // => [[0, 1], [0], [0, 1], [1]]
```

The four corner cells share the two circumcenter vertices at the square's center.

## See Also

[`voronoin`](../../spatial/b-v/voronoin.md) (spatial) extends to N-D with the infinity vertex; [`voronoiDiagram`](../../shapes/p-x/voronoiDiagram.md) (shapes) clips to a box.
