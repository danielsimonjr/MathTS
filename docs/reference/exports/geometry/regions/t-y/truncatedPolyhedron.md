# truncatedPolyhedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
truncatedPolyhedron(poly: SpatialPolyhedronObject | { readonly vertices: readonly (readonly number[])[]; readonly faces: readonly (readonly number[])[]; }, ratio?: number): SpatialPolyhedronObject
```

**See Also:** [`smoothMesh`](../s/smoothMesh.md) · [`subdivisionRegion`](../s/subdivisionRegion.md) · [`triangulateMesh`](triangulateMesh.md) · [`uniformPolyhedron`](uniformPolyhedron.md)
<!-- END GENERATED -->

Truncate a polyhedron's vertices (Mathematica `TruncatedPolyhedron` parity).

## Details

- Each vertex is cut by a plane, turning it into a new face; edges shrink accordingly.
- Accepts a `PolyhedronRegion` or `{ vertices, faces }`.

## Examples

### Basic Examples

```ts
truncatedPolyhedron(Icosahedron()).vertices.length; // => 60
truncatedPolyhedron(Icosahedron()).faces.length; // => 32
```

## See Also

[`augmentedPolyhedron`](../a-b/augmentedPolyhedron.md), [`beveledPolyhedron`](../a-b/beveledPolyhedron.md), and [`dualPolyhedron`](../d-f/dualPolyhedron.md).
