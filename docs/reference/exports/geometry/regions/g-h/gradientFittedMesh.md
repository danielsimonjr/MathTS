# gradientFittedMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
gradientFittedMesh(points: readonly (readonly number[])[], opts?: GradientFittedMeshOptions): DiscreteMeshRegionObject
```

**See Also:** [`adjacentMeshCells`](../a-b/adjacentMeshCells.md) · [`arrayMesh`](../a-b/arrayMesh.md) · [`augmentedPolyhedron`](../a-b/augmentedPolyhedron.md) · [`beveledPolyhedron`](../a-b/beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](../a-b/boundaryDiscretizeRegion.md) · [`boundaryMesh`](../a-b/boundaryMesh.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md)
<!-- END GENERATED -->

Reconstruct a mesh fitted to a point cloud with local gradient estimation (Mathematica `GradientFittedMesh` parity).

## Details

- 2-D input: local outward normals from radial/centroid-oriented k-NN PCA feed a marching-squares isosurface extraction, giving a boundary mesh of the outline.
- 3-D input: a closed triangulated surface mesh fitted to the cloud.
- `opts` accepts `{ neighbors?, resolution? }`; at least 3 distinct 2-D points or 4 distinct 3-D points are needed.
- The result is a mesh-family region that passes `boundaryMeshRegionQ`.

## Examples

### Basic Examples

```ts
gradientFittedMesh(
  [
    [0, 0],
    [1, 0],
    [0.5, 1],
    [0, 1],
    [1, 1],
  ],
  { neighbors: 3 }
).kind; // => "boundaryMesh"
```

## See Also

[`reconstructionMesh`](../r-1/reconstructionMesh.md), [`concaveHullMesh`](../c/concaveHullMesh.md), and [`smoothMesh`](../s/smoothMesh.md).
