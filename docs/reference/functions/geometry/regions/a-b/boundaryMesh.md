# boundaryMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
boundaryMesh(mesh: DiscreteMeshRegionObject | SolidPolyhedronRegionObject): BoundaryMeshRegionObject
```

**See Also:** [`adjacentMeshCells`](adjacentMeshCells.md) · [`arrayMesh`](arrayMesh.md) · [`augmentedPolyhedron`](augmentedPolyhedron.md) · [`beveledPolyhedron`](beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](boundaryDiscretizeRegion.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md) · [`connectedMeshComponents`](../c/connectedMeshComponents.md)
<!-- END GENERATED -->

Extract the `(d - 1)`-dimensional boundary of a mesh (Mathematica `BoundaryMesh` parity).

## Details

- Accepts a mesh region or polyhedron region; unknown values throw `Error` (`expected a MeshRegion or PolyhedronRegion`).
- The result is a `BoundaryMeshRegion` holding the exterior boundary facets with compacted vertex indices.
- Interior facets (shared by two cells) are removed; boundary facets (one incident cell) are kept.

## Examples

### Basic Examples

```ts
boundaryMesh(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1]))).kind; // => "boundaryMesh"
```

## See Also

[`boundaryDiscretizeRegion`](boundaryDiscretizeRegion.md), [`discretizeRegion`](../d-f/discretizeRegion.md), and [`boundaryMeshRegionQ`](boundaryMeshRegionQ.md).
