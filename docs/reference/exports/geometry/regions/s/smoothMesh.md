# smoothMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
smoothMesh(mesh: SpatialMeshObject | SpatialPolyhedronObject | { readonly vertices: readonly (readonly number[])[]; readonly cells?: SpatialMeshCells; readonly faces?: readonly (readonly number[])[]; }, opts?: SmoothMeshOptions): SpatialMeshObject
```

**See Also:** [`subdivisionRegion`](subdivisionRegion.md) · [`triangulateMesh`](../t-y/triangulateMesh.md) · [`truncatedPolyhedron`](../t-y/truncatedPolyhedron.md) · [`uniformPolyhedron`](../t-y/uniformPolyhedron.md)
<!-- END GENERATED -->

Laplacian smoothing of a mesh (Mathematica `SmoothMesh` parity after the Conway family).

## Details

- Interior vertices move toward the average of their neighbours; boundary vertices stay, and the option set controls iterations and strength.
- Accepts meshes, polyhedra or plain `{ vertices, faces }`; the result is a mesh-family region.

## Examples

### Basic Examples

```ts
smoothMesh(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1]))).kind; // => "mesh"
```

## See Also

[`subdivisionRegion`](subdivisionRegion.md), [`remesh`](../r-2/remesh.md), and [`gradientFittedMesh`](../g-h/gradientFittedMesh.md).
