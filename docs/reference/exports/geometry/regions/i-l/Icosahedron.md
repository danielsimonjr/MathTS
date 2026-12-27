# Icosahedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
Icosahedron(optionsOrCenter?: PlatonicSolidOptions | readonly [number, number, number], edgeLength?: number): PolyhedronRegion
```

**See Also:** [`Dodecahedron`](../d-f/Dodecahedron.md) · [`Hexahedron`](../g-h/Hexahedron.md) · [`Polyhedron`](../o-p/Polyhedron.md)
<!-- END GENERATED -->

Regular 3-D icosahedron, default edge length `1` (Mathematica `Icosahedron` parity).

## Details

- Defaults to center `[0, 0, 0]` and edge length `1`: 12 vertices, 20 equilateral triangular faces.
- Exact volume `5 * (3 + sqrt(5)) / 12` and surface area `5 * sqrt(3)` at the default edge length.
- Accepts a center `[cx, cy, cz]` or options `{ center, edgeLength, radius }`; `radius` (circumradius) and `edgeLength` are mutually exclusive.

## Examples

### Basic Examples

```ts
Icosahedron().measure(); // => 2.1816949906249117
Icosahedron().boundaryMeasure(); // => 8.660254037844389
```

### Scope

```ts
Icosahedron().contains([0, 0, 0]); // => true
Icosahedron({ center: [1, 0, 0], edgeLength: 2 }).measure(); // => 17.453559924999297
```

## See Also

[`Dodecahedron`](../d-f/Dodecahedron.md), [`tetrahedron`](../t-y/tetrahedron.md), and [`uniformPolyhedron`](../t-y/uniformPolyhedron.md).
