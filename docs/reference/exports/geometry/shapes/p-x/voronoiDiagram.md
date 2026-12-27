# voronoiDiagram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/extended.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
voronoiDiagram(pointsInput: NativeMatrixInput<number[][]>, bounds: [f64, f64, f64, f64]): { vertices: number[][]; regions: number[][]; }
```

**See Also:** [`area`](../a-n/area.md) · [`centroid`](../a-n/centroid.md) · [`chebyshevDistance`](../a-n/chebyshevDistance.md) · [`coordinateTransform`](../a-n/coordinateTransform.md) · [`delaunayTriangulation`](../a-n/delaunayTriangulation.md) · [`kdTree`](../a-n/kdTree.md) · [`kdTreeNearest`](../a-n/kdTreeNearest.md) · [`manhattanDistance`](../a-n/manhattanDistance.md)
<!-- END GENERATED -->

Clipped 2-D Voronoi diagram: circumcenter vertices and per-point regions.

## Details

- `voronoiDiagram(points, bounds)` builds the Delaunay triangulation and returns `{ vertices, regions }`. `regions[p]` lists the vertex indices (into `vertices`) of the cell of point `p`.
- `bounds` is the required clipping box `[xMin, yMin, xMax, yMax]`; circumcenters outside it are pulled to the box edge.
- Degenerate (near-collinear) triangles are skipped, so their circumcenter contributes no vertex; a singleton region `[]` marks points with no clipped cell vertices.
- Region indices are gathered per triangle, so their order is not sorted around the cell.

## Examples

### Basic Examples

```ts
const vd = voronoiDiagram(
  [
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ],
  [0, 0, 4, 3]
);
vd.vertices; // => [[2, 1.5], [2, 1.5]]
vd.regions; // => [[0, 1], [0], [0, 1], [1]]
```

Both triangles of the rectangle share the center `[2, 1.5]`, so two vertices coincide at the center.

### Possible Issues

- Region index lists are not ordered around the cell outline; sort or traverse the Delaunay edges for a walkable boundary.

## See Also

[`delaunayTriangulation`](../a-n/delaunayTriangulation.md) computes the dual triangulation; [`voronoi`](../../hulls-tessellation/a-v/voronoi.md) (hulls-tessellation) and [`voronoin`](../../spatial/b-v/voronoin.md) (`spatial`) are the structured and MATLAB-parity forms.
