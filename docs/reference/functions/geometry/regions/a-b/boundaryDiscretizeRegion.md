# boundaryDiscretizeRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
boundaryDiscretizeRegion(reg: GeometricRegionSpec, opts?: RegionDiscretizeOptions): BoundaryMeshRegionObject
```

**See Also:** [`adjacentMeshCells`](adjacentMeshCells.md) · [`arrayMesh`](arrayMesh.md) · [`augmentedPolyhedron`](augmentedPolyhedron.md) · [`beveledPolyhedron`](beveledPolyhedron.md) · [`boundaryMesh`](boundaryMesh.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md) · [`connectedMeshComponents`](../c/connectedMeshComponents.md)
<!-- END GENERATED -->

Discretize the boundary of a region into a surface `BoundaryMeshRegion` (Mathematica `BoundaryDiscretizeRegion` parity).

## Details

- Produces a `(d - 1)`-dimensional boundary mesh: triangles for a 3-D solid, segments for a 2-D region.
- Built-ins use analytic meshes (UV sphere for an ellipsoid surface, lattice segments for a cuboid); other bounded regions triangulate their boundary.
- `opts` accepts a resolution knob for mesh density (an ellipsoid with default settings yields 1250 vertices and 1248 triangles).
- The result passes `boundaryMeshRegionQ`; volume queries are not available on the boundary mesh, only surface measures.

## Examples

### Basic Examples

```ts
boundaryDiscretizeRegion(cuboid([0, 0, 0], [1, 1, 1])).kind; // => "boundaryMesh"
meshCellCount(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [2, 1, 1]))); // => [1250, 2496, 1248]
```

## See Also

[`discretizeRegion`](../d-f/discretizeRegion.md), [`boundaryMesh`](boundaryMesh.md), and [`boundaryMeshRegionQ`](boundaryMeshRegionQ.md).
