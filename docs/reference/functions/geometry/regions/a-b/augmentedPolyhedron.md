# augmentedPolyhedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
augmentedPolyhedron(poly: SolidPolyhedronRegionObject | { readonly vertices: readonly (readonly number[])[]; readonly faces: readonly (readonly number[])[]; }, height?: number): SolidPolyhedronRegionObject
```

**See Also:** [`adjacentMeshCells`](adjacentMeshCells.md) · [`arrayMesh`](arrayMesh.md) · [`beveledPolyhedron`](beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](boundaryDiscretizeRegion.md) · [`boundaryMesh`](boundaryMesh.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md) · [`connectedMeshComponents`](../c/connectedMeshComponents.md)
<!-- END GENERATED -->

Augment a polyhedron with a pyramid over each face (Conway `kis`, Mathematica `AugmentedPolyhedron` parity).

## Details

- Each face gains an apex placed at height `height` along the outward face normal; the default is `0.5 * averageEdgeLength`.
- Faces become fans of triangles; vertices multiply by roughly the face count.
- Works on a `PolyhedronRegion` or a plain `{ vertices, faces }`; the result is a closed `PolyhedronRegion`.

## Examples

### Basic Examples

```ts
augmentedPolyhedron(Icosahedron()).vertices.length; // => 32
```

## See Also

[`beveledPolyhedron`](beveledPolyhedron.md), [`dualPolyhedron`](../d-f/dualPolyhedron.md), and [`truncatedPolyhedron`](../t-y/truncatedPolyhedron.md).
