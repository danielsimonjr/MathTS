# triangulateMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
triangulateMesh(input: readonly (readonly number[])[] | SpatialMeshObject | SpatialPolyhedronObject | { readonly vertices: readonly (readonly number[])[]; readonly cells?: SpatialMeshCells; readonly faces?: readonly (readonly number[])[]; }, opts?: TriangulateMeshOptions): SpatialMeshObject
```

**See Also:** [`smoothMesh`](../s/smoothMesh.md) · [`subdivisionRegion`](../s/subdivisionRegion.md) · [`truncatedPolyhedron`](truncatedPolyhedron.md) · [`uniformPolyhedron`](uniformPolyhedron.md)
<!-- END GENERATED -->

Triangulate a point set or refine a mesh (Mathematica `TriangulateMesh` parity).

## Details

- A 2-D point set gains a Delaunay-conforming triangle mesh; non-simplicial meshes are refined to simplices.
- 3-D inputs triangulate the surface mesh of the samples.
- The result is a mesh-family region.

## Examples

### Basic Examples

```ts
triangulateMesh([
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
  [0.5, 0.5],
]).kind; // => "mesh"
```

## See Also

[`reconstructionMesh`](../r-1/reconstructionMesh.md), [`refineMesh`](../r-1/refineMesh.md), and [`polyhedronDecomposition`](../o-p/polyhedronDecomposition.md).
