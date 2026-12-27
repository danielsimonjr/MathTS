# arrayMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
arrayMesh(arr: readonly (number | boolean)[] | readonly (readonly (number | boolean)[])[] | readonly (readonly (readonly (number | boolean)[])[])[]): DiscreteMeshRegionObject
```

**See Also:** [`adjacentMeshCells`](adjacentMeshCells.md) · [`augmentedPolyhedron`](augmentedPolyhedron.md) · [`beveledPolyhedron`](beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](boundaryDiscretizeRegion.md) · [`boundaryMesh`](boundaryMesh.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md) · [`connectedMeshComponents`](../c/connectedMeshComponents.md)
<!-- END GENERATED -->

Convert a numeric or boolean array into a unit-cell `MeshRegion` (Mathematica `ArrayMesh` parity).

## Details

- Truthy entries become unit intervals (1-D), unit squares (2-D), or unit cubes (3-D), with shared, deduplicated vertices.
- The mesh carries cells for every non-trivial dimension: vertices, edges, and faces derived from the occupied cells.
- Accepts 1-D, 2-D, or 3-D arrays of numbers or booleans.

## Examples

### Basic Examples

```ts
arrayMesh([
  [1, 0],
  [0, 1],
]).kind; // => "mesh"
meshCellCount(
  arrayMesh([
    [1, 0],
    [0, 1],
  ])
); // => [7, 8, 2]
```

## See Also

[`MeshRegion`](../m-n/MeshRegion.md), [`discretizeRegion`](../d-f/discretizeRegion.md), and [`mengerMesh`](../m-n/mengerMesh.md).
