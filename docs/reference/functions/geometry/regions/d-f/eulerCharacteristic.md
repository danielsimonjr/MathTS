# eulerCharacteristic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
eulerCharacteristic(reg: GeometricRegionSpec): number
```

**See Also:** [`adjacentMeshCells`](../a-b/adjacentMeshCells.md) · [`arrayMesh`](../a-b/arrayMesh.md) · [`augmentedPolyhedron`](../a-b/augmentedPolyhedron.md) · [`beveledPolyhedron`](../a-b/beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](../a-b/boundaryDiscretizeRegion.md) · [`boundaryMesh`](../a-b/boundaryMesh.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md)
<!-- END GENERATED -->

Topological Euler characteristic `chi = V - E + F` of a mesh or region (Mathematica `EulerCharacteristic` parity).

## Details

- Computed from the mesh cell counts by dimension (`V - E + F - C` for 3-cells where present).
- For every closed 2-manifold surface mesh the value is `2 - 2 * genus`.
- Accepts mesh regions, polyhedron regions, and region specifications.

## Examples

### Basic Examples

```ts
eulerCharacteristic(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1]))); // => 2
```

## See Also

[`polyhedronGenus`](../o-p/polyhedronGenus.md), [`meshCellCount`](../m-n/meshCellCount.md), and [`findMeshDefects`](findMeshDefects.md).
