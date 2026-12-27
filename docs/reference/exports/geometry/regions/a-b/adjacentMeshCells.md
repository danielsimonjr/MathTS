# adjacentMeshCells

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
adjacentMeshCells(mesh: DiscreteMeshRegionObject | SolidPolyhedronRegionObject, cellSpec: MeshCellSpec, targetDim?: 0 | 1 | 2 | 3, opts?: AdjacentMeshCellsOptions): MeshCellSpec[]
```

**See Also:** [`arrayMesh`](arrayMesh.md) · [`augmentedPolyhedron`](augmentedPolyhedron.md) · [`beveledPolyhedron`](beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](boundaryDiscretizeRegion.md) · [`boundaryMesh`](boundaryMesh.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md) · [`connectedMeshComponents`](../c/connectedMeshComponents.md)
<!-- END GENERATED -->

Cells of one dimension adjacent to a mesh cell (Mathematica `AdjacentMeshCells` parity).

## Details

- `adjacentMeshCells(mesh, [dim, index], targetDim?)` lists the `[targetDim, index]` cells sharing geometry with the query cell (default target: the same dimension; default sharing: at least one vertex).
- Mesh and polyhedron region inputs come from the mesh family.

## Examples

### Basic Examples

```ts
const m = boundaryDiscretizeRegion(cuboid([0, 0, 0], [1, 1, 1]));
adjacentMeshCells(m, [2, 0]).length; // => 4
```

## See Also

[`meshCells`](../m-n/meshCells.md), [`meshCellIndex`](../m-n/meshCellIndex.md), and [`nearestMeshCells`](../m-n/nearestMeshCells.md).
