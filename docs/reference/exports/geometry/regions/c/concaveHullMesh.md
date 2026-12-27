# concaveHullMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
concaveHullMesh(points: readonly (readonly number[])[], alpha?: number): DiscreteMeshRegionObject
```

**See Also:** [`adjacentMeshCells`](../a-b/adjacentMeshCells.md) · [`arrayMesh`](../a-b/arrayMesh.md) · [`augmentedPolyhedron`](../a-b/augmentedPolyhedron.md) · [`beveledPolyhedron`](../a-b/beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](../a-b/boundaryDiscretizeRegion.md) · [`boundaryMesh`](../a-b/boundaryMesh.md) · [`canonicalizePolyhedron`](canonicalizePolyhedron.md) · [`connectedMeshComponents`](connectedMeshComponents.md)
<!-- END GENERATED -->

2-D concave hull (alpha-shape) mesh of a point set (Mathematica `ConcaveHullMesh` parity).

## Details

- Builds on the Delaunay triangulation filtered by a circumradius cutoff `alpha`. When `alpha` is omitted, the smallest value keeping the triangulation connected is chosen (or the full Delaunay hull for three points).
- Returns a `MeshRegion` of the kept triangles; interior points never appear on the hull.
- Requires at least 3 distinct 2-D points.

## Examples

### Basic Examples

```ts
const hull = concaveHullMesh(
  [
    [0, 0],
    [2, 0],
    [1, 1],
    [0.4, 0.4],
    [1.6, 0.4],
    [1, 1.6],
  ],
  1.5
);
hull.kind; // => "mesh"
meshCellCount(hull); // => [6, 3, 1]
```

## See Also

[`alphaShape`](../../hulls-tessellation/a-v/alphaShape.md) (the triangulation filter), [`convexPolyhedronQ`](convexPolyhedronQ.md), and [`reconstructionMesh`](../r-1/reconstructionMesh.md).
