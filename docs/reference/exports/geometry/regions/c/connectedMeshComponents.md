# connectedMeshComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
connectedMeshComponents(mesh: DiscreteMeshRegionObject | SolidPolyhedronRegionObject): DiscreteMeshRegionObject[]
```

**See Also:** [`adjacentMeshCells`](../a-b/adjacentMeshCells.md) · [`arrayMesh`](../a-b/arrayMesh.md) · [`augmentedPolyhedron`](../a-b/augmentedPolyhedron.md) · [`beveledPolyhedron`](../a-b/beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](../a-b/boundaryDiscretizeRegion.md) · [`boundaryMesh`](../a-b/boundaryMesh.md) · [`canonicalizePolyhedron`](canonicalizePolyhedron.md) · [`concaveHullMesh`](concaveHullMesh.md)
<!-- END GENERATED -->

Split a mesh into topologically connected components (Mathematica `ConnectedMeshComponents` parity).

## Details

- A component is a maximal set of cells linked by shared vertices (default sharing mode).
- The result array holds one mesh per component with compacted vertex indices, in deterministic order.
- Accepts a mesh region or polyhedron region from the mesh family (`discretizeRegion`, `boundaryDiscretizeRegion`, `arrayMesh`, ...).

## Examples

### Basic Examples

```ts
connectedMeshComponents(boundaryDiscretizeRegion(cuboid([0, 0, 0], [1, 1, 1]))).length; // => 1
```

### Scope

```ts
connectedMeshComponents(
  arrayMesh([
    [1, 0],
    [0, 1],
  ])
).length; // => 1
```

## See Also

[`dimensionalMeshComponents`](../d-f/dimensionalMeshComponents.md), [`adjacentMeshCells`](../a-b/adjacentMeshCells.md), and [`findMeshDefects`](../d-f/findMeshDefects.md).
