# canonicalizePolyhedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
canonicalizePolyhedron(poly: SolidPolyhedronRegionObject | { readonly vertices: readonly (readonly number[])[]; readonly faces: readonly (readonly number[])[]; }, tol?: number): SolidPolyhedronRegionObject
```

**See Also:** [`adjacentMeshCells`](../a-b/adjacentMeshCells.md) · [`arrayMesh`](../a-b/arrayMesh.md) · [`augmentedPolyhedron`](../a-b/augmentedPolyhedron.md) · [`beveledPolyhedron`](../a-b/beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](../a-b/boundaryDiscretizeRegion.md) · [`boundaryMesh`](../a-b/boundaryMesh.md) · [`concaveHullMesh`](concaveHullMesh.md) · [`connectedMeshComponents`](connectedMeshComponents.md)
<!-- END GENERATED -->

Put a closed 3-D polyhedron into canonical form (Mathematica `CanonicalizePolyhedron` parity).

## Details

- Merges coincident vertices within `tol` (default `1e-12`), removes degenerate faces, and compacts unreferenced vertices.
- Enforces consistent outward counter-clockwise face orientation with positive signed volume.
- Accepts a `PolyhedronRegion` or a plain `{ vertices, faces }`.

## Examples

### Basic Examples

```ts
canonicalizePolyhedron(Icosahedron()).vertices.length; // => 12
canonicalizePolyhedron(Icosahedron()).faces.length; // => 20
```

## See Also

[`canonicalizeRegion`](canonicalizeRegion.md), [`canonicalizePolygon`](canonicalizePolygon.md), and [`convexPolyhedronQ`](convexPolyhedronQ.md).
