# discretizeRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
discretizeRegion(reg: GeometricRegionSpec, opts?: RegionDiscretizeOptions): DiscreteMeshRegionObject
```

**See Also:** [`adjacentMeshCells`](../a-b/adjacentMeshCells.md) · [`arrayMesh`](../a-b/arrayMesh.md) · [`augmentedPolyhedron`](../a-b/augmentedPolyhedron.md) · [`beveledPolyhedron`](../a-b/beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](../a-b/boundaryDiscretizeRegion.md) · [`boundaryMesh`](../a-b/boundaryMesh.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md)
<!-- END GENERATED -->

Discretize a bounded region into a mesh (Mathematica `DiscretizeRegion` parity).

## Details

- Bounded region specifications are meshed directly (a cuboid becomes a structured lattice: 8 vertices, 12 edges, 6 faces, 1 hexahedral cell); polyhedra and meshes pass through canonicalization.
- `opts.resolution` controls sampling density. Supply an integer from `3` through `256`. The default is `24` in two dimensions and `10` in three.
- RegionObject-family values and unbounded regions are rejected; the result passes `meshRegionQ`.

## Examples

### Basic Examples

```ts
discretizeRegion(cuboid([0, 0, 0], [1, 1, 1])).kind; // => "mesh"
meshCellCount(discretizeRegion(cuboid([0, 0, 0], [1, 1, 1]))); // => [8, 12, 6, 1]
```

## See Also

[`boundaryDiscretizeRegion`](../a-b/boundaryDiscretizeRegion.md), [`refineMesh`](../r-1/refineMesh.md), and [`remesh`](../r-2/remesh.md).
