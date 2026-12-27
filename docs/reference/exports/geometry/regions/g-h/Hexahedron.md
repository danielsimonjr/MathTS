# Hexahedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
Hexahedron(vertices?: NativeMatrixInput<number[][]>): PolyhedronRegion
```

**See Also:** [`Dodecahedron`](../d-f/Dodecahedron.md) · [`Icosahedron`](../i-l/Icosahedron.md) · [`Polyhedron`](../o-p/Polyhedron.md)
<!-- END GENERATED -->

3-D hexahedron, defaulting to the unit cube `[-0.5, 0.5]^3` (Mathematica `Hexahedron` parity).

## Details

- With no arguments the region is the canonical unit cube: edge length `1`, volume `1`, surface area `6`.
- With 8 vertices (`[p0..p3]` bottom face, `[p4..p7]` top face) the region is the corresponding polyhedron, built on the general `Polyhedron` machinery.
- Volume, surface area, containment and signed distance come from the exact polyhedron kernels.

## Examples

### Basic Examples

```ts
Hexahedron().measure(); // => 1
Hexahedron().boundaryMeasure(); // => 6
Hexahedron().dimension; // => 3
```

### Scope

```ts
Hexahedron().contains([0.4, 0.4, 0.4]); // => true
```

### Possible Issues

- Passing vertices requires the 8-vertex bottom-then-top ordering; other orders produce a differently shaped (possibly invalid) polyhedron.

## See Also

[`Polyhedron`](../o-p/Polyhedron.md), [`cuboid`](../c/cuboid.md), and [`parallelepiped`](../o-p/parallelepiped.md).
