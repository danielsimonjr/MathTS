# beveledPolyhedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
beveledPolyhedron(poly: SolidPolyhedronRegionObject | { readonly vertices: readonly (readonly number[])[]; readonly faces: readonly (readonly number[])[]; }, ratio?: number): SolidPolyhedronRegionObject
```

**See Also:** [`adjacentMeshCells`](adjacentMeshCells.md) · [`arrayMesh`](arrayMesh.md) · [`augmentedPolyhedron`](augmentedPolyhedron.md) · [`boundaryDiscretizeRegion`](boundaryDiscretizeRegion.md) · [`boundaryMesh`](boundaryMesh.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md) · [`connectedMeshComponents`](../c/connectedMeshComponents.md)
<!-- END GENERATED -->

Bevel (chamfer) a polyhedron by insetting each face (Mathematica `BeveledPolyhedron` parity).

## Details

- Each original face becomes an inset face, each original edge a bevel quad, and each original vertex a cap face.
- The inset fraction `ratio` lies in `(0, 0.5)` (default `0.2`).
- Works on a `PolyhedronRegion` or a plain `{ vertices, faces }`.

## Examples

### Basic Examples

```ts
beveledPolyhedron(Icosahedron()).vertices.length; // => 60
```

## See Also

[`augmentedPolyhedron`](augmentedPolyhedron.md), [`dualPolyhedron`](../d-f/dualPolyhedron.md), and [`uniformPolyhedron`](../t-y/uniformPolyhedron.md).
