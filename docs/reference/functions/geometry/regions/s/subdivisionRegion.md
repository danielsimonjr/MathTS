# subdivisionRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
subdivisionRegion(mesh: SpatialMeshObject | SpatialPolyhedronObject | { readonly vertices: readonly (readonly number[])[]; readonly cells?: SpatialMeshCells; readonly faces?: readonly (readonly number[])[]; }, level?: number, scheme?: SubdivisionScheme): SubdivisionRegionObject
```

**See Also:** [`smoothMesh`](smoothMesh.md) · [`triangulateMesh`](../t-y/triangulateMesh.md) · [`truncatedPolyhedron`](../t-y/truncatedPolyhedron.md) · [`uniformPolyhedron`](../t-y/uniformPolyhedron.md)
<!-- END GENERATED -->

Subdivide a mesh into smaller cells (Mathematica `SubdivisionRegion` parity).

## Details

- Splits each cell into sub-cells with shared vertices; the result is a mesh-family region.
- Options control the subdivision level for meshes, polyhedra and plain vertex/face inputs.

## Examples

### Basic Examples

```ts
subdivisionRegion(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1]))).kind; // => "mesh"
```

## See Also

[`triangulateMesh`](../t-y/triangulateMesh.md), [`truncatedPolyhedron`](../t-y/truncatedPolyhedron.md), and [`beveledPolyhedron`](../a-b/beveledPolyhedron.md).
