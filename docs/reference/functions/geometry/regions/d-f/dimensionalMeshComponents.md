# dimensionalMeshComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
dimensionalMeshComponents(mesh: DiscreteMeshRegionObject | SolidPolyhedronRegionObject): DiscreteMeshRegionObject[]
```

**See Also:** [`adjacentMeshCells`](../a-b/adjacentMeshCells.md) · [`arrayMesh`](../a-b/arrayMesh.md) · [`augmentedPolyhedron`](../a-b/augmentedPolyhedron.md) · [`beveledPolyhedron`](../a-b/beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](../a-b/boundaryDiscretizeRegion.md) · [`boundaryMesh`](../a-b/boundaryMesh.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md)
<!-- END GENERATED -->

Split a mixed-dimension mesh into pure-dimensional sub-meshes (Mathematica `DimensionalMeshComponents` parity).

## Details

- Groups the mesh's cells by cell dimension (`0`, `1`, `2`, `3`) and emits one mesh per populated dimension, in ascending order.
- Accepts mesh and polyhedron regions of the mesh family.
- A single-dimension mesh yields a one-element array.

## Examples

### Basic Examples

```ts
dimensionalMeshComponents(
  arrayMesh([
    [1, 0],
    [0, 1],
  ])
).length; // => 1
```

## See Also

[`connectedMeshComponents`](../c/connectedMeshComponents.md), [`meshCells`](../m-n/meshCells.md), and [`meshCellCount`](../m-n/meshCellCount.md).
