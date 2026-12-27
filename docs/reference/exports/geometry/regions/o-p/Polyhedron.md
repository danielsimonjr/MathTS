# Polyhedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
Polyhedron(verticesInput: NativeMatrixInput<number[][]>, facesInput: readonly (readonly number[])[], kind?: string): PolyhedronRegion
```

**See Also:** [`Dodecahedron`](../d-f/Dodecahedron.md) · [`Hexahedron`](../g-h/Hexahedron.md) · [`Icosahedron`](../i-l/Icosahedron.md)
<!-- END GENERATED -->

Closed 3-D polyhedron with arbitrary polygonal faces (Mathematica `Polyhedron` parity).

## Details

- Works for both convex and non-convex closed meshes: exact volume via the signed-tetrahedron divergence theorem, exact surface area via a triangulated face sum.
- Interior containment uses the van Oosterom–Strackee generalized solid-angle winding number, which is immune to ray–edge and ray–vertex degeneracies.
- `signedDistance` uses Ericson's Voronoi-region point-to-triangle distance, signed by the winding number.
- Faces are polygonal (each a list of `>= 3` 0-based vertex indices) with outward orientation.

## Examples

### Basic Examples

```ts
const v = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const f = [
  [0, 2, 1],
  [0, 1, 3],
  [0, 3, 2],
  [1, 2, 3],
];
const p = Polyhedron(v, f);
p.measure(); // => 0.16666666666666666
```

### Scope

```ts
const v = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const f = [
  [0, 2, 1],
  [0, 1, 3],
  [0, 3, 2],
  [1, 2, 3],
];
const p = Polyhedron(v, f);
p.contains([0.2, 0.2, 0.2]); // => true
p.kind; // => "Polyhedron"
```

## See Also

[`Hexahedron`](../g-h/Hexahedron.md), [`Dodecahedron`](../d-f/Dodecahedron.md), [`Icosahedron`](../i-l/Icosahedron.md), and [`convexPolyhedronQ`](../c/convexPolyhedronQ.md).
