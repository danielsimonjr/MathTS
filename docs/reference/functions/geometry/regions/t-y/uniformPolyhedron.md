# uniformPolyhedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
uniformPolyhedron(spec: UniformPolyhedronName | readonly [number, number], opts?: UniformPolyhedronOptions): SpatialPolyhedronObject
```

**See Also:** [`smoothMesh`](../s/smoothMesh.md) · [`subdivisionRegion`](../s/subdivisionRegion.md) · [`triangulateMesh`](triangulateMesh.md) · [`truncatedPolyhedron`](truncatedPolyhedron.md)
<!-- END GENERATED -->

Uniform polyhedron by name or vertex-figure (Mathematica `UniformPolyhedron` parity).

## Details

- Names the Platonic solids by their capitalized names (`'Octahedron'`, `'Icosahedron'`, ...) or a vertex figure `{m, n}` for the regular solid; other names throw `RangeError` (`unsupported polyhedron`).
- The default edge length matches Mathematica's `UniformPolyhedron[l]` convention.

## Examples

### Basic Examples

```ts
uniformPolyhedron([3, 4]).measure(); // => 0.47140452079103184
```

## See Also

[`octahedron`](../o-p/octahedron.md), [`Icosahedron`](../i-l/Icosahedron.md), and [`Dodecahedron`](../d-f/Dodecahedron.md).
