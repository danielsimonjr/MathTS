# Dodecahedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
Dodecahedron(optionsOrCenter?: PlatonicSolidOptions | readonly [number, number, number], edgeLength?: number): PolyhedronRegion
```

**See Also:** [`Hexahedron`](../g-h/Hexahedron.md) · [`Icosahedron`](../i-l/Icosahedron.md) · [`Polyhedron`](../o-p/Polyhedron.md)
<!-- END GENERATED -->

Regular 3-D dodecahedron, default edge length `1` (Mathematica `Dodecahedron` parity).

## Details

- Defaults to center `[0, 0, 0]` and edge length `1`: 20 vertices, 12 regular pentagonal faces.
- Exact volume `(15 + 7 * sqrt(5)) / 4` and surface area `3 * sqrt(25 + 10 * sqrt(5))` for the default edge length.
- Accepts a center `[cx, cy, cz]` as the first argument or an options object `{ center, edgeLength, radius }`; `radius` (circumradius) and `edgeLength` are mutually exclusive.

## Examples

### Basic Examples

```ts
Dodecahedron().measure(); // => 7.663118960624634
Dodecahedron().boundaryMeasure(); // => 20.645728807067602
```

### Scope

```ts
Dodecahedron().contains([0, 0, 0]); // => true
```

## See Also

[`Icosahedron`](../i-l/Icosahedron.md), [`Hexahedron`](../g-h/Hexahedron.md), and [`uniformPolyhedron`](../t-y/uniformPolyhedron.md).
