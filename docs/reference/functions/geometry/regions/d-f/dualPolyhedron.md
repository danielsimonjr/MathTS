# dualPolyhedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
dualPolyhedron(poly: SolidPolyhedronRegionObject | { readonly vertices: readonly (readonly number[])[]; readonly faces: readonly (readonly number[])[]; }, opts?: DualPolyhedronOptions): SolidPolyhedronRegionObject
```

**See Also:** [`adjacentMeshCells`](../a-b/adjacentMeshCells.md) · [`arrayMesh`](../a-b/arrayMesh.md) · [`augmentedPolyhedron`](../a-b/augmentedPolyhedron.md) · [`beveledPolyhedron`](../a-b/beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](../a-b/boundaryDiscretizeRegion.md) · [`boundaryMesh`](../a-b/boundaryMesh.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md)
<!-- END GENERATED -->

Dual of a polyhedron: one vertex per face, joined along shared edges (Mathematica `DualPolyhedron` parity).

## Details

- Vertices of the dual sit at the face centroids; two dual vertices connect when the parent faces share an edge.
- The dual of a closed convex polyhedron is closed and convex; the parent polyhedron drives orientation.
- Accepts a `PolyhedronRegion` or `{ vertices, faces }`.

## Examples

### Basic Examples

```ts
dualPolyhedron(Icosahedron()).measure(); // => 4.774575140626308
```

## See Also

[`augmentedPolyhedron`](../a-b/augmentedPolyhedron.md), [`beveledPolyhedron`](../a-b/beveledPolyhedron.md), and [`uniformPolyhedron`](../t-y/uniformPolyhedron.md).
