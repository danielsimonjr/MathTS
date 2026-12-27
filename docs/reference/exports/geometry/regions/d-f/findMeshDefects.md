# findMeshDefects

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
findMeshDefects(mesh: DiscreteMeshRegionObject | SolidPolyhedronRegionObject, tol?: number): MeshDefectsResult
```

**See Also:** [`adjacentMeshCells`](../a-b/adjacentMeshCells.md) · [`arrayMesh`](../a-b/arrayMesh.md) · [`augmentedPolyhedron`](../a-b/augmentedPolyhedron.md) · [`beveledPolyhedron`](../a-b/beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](../a-b/boundaryDiscretizeRegion.md) · [`boundaryMesh`](../a-b/boundaryMesh.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md)
<!-- END GENERATED -->

Inspect a mesh for topological and geometric defects (Mathematica `FindMeshDefects` parity).

## Details

- Reports: `isolatedVertices`, `duplicateVertices`, `boundaryEdges`, `overconnectedEdges`, `degenerateCells`, `inconsistentOrientation`, `duplicateCells` — each a list from the tolerance `tol` (default `1e-12`).
- A clean closed mesh reports empty lists for all seven keys.
- Accepts mesh region and polyhedron region inputs.

## Examples

### Basic Examples

```ts
Object.keys(findMeshDefects(boundaryDiscretizeRegion(cuboid([0, 0, 0], [1, 1, 1])))).length; // => 7
```

## See Also

[`repairMesh`](../r-2/repairMesh.md), [`eulerCharacteristic`](eulerCharacteristic.md), and [`connectedMeshComponents`](../c/connectedMeshComponents.md).
