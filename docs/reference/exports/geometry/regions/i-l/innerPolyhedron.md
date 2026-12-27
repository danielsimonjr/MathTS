# innerPolyhedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
innerPolyhedron(poly: SolidPolyhedronRegionObject | { readonly vertices: readonly (readonly number[])[]; readonly faces: readonly (readonly number[])[]; }): SolidPolyhedronRegionObject
```

**See Also:** [`adjacentMeshCells`](../a-b/adjacentMeshCells.md) · [`arrayMesh`](../a-b/arrayMesh.md) · [`augmentedPolyhedron`](../a-b/augmentedPolyhedron.md) · [`beveledPolyhedron`](../a-b/beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](../a-b/boundaryDiscretizeRegion.md) · [`boundaryMesh`](../a-b/boundaryMesh.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md)
<!-- END GENERATED -->

Inscribed polyhedron obtained by insetting each face (Mathematica `InnerPolyhedron` parity).

## Details

- Each face is inset toward the polyhedron's interior and the inset faces are stitched into a closed inner polyhedron.
- Accepts a `PolyhedronRegion` or a `{ vertices, faces }`; works for convex inputs; a closed manifold result is guaranteed only for convex inputs.
- The companion `outerPolyhedron` builds the beveled outer shell instead.

## Examples

### Basic Examples

```ts
innerPolyhedron(Icosahedron()).vertices.length; // => 12
```

## See Also

[`outerPolyhedron`](../o-p/outerPolyhedron.md), [`beveledPolyhedron`](../a-b/beveledPolyhedron.md), and [`insphere`](insphere.md).
