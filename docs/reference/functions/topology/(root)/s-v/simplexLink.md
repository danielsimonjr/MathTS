# simplexLink

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/complex.ts)

**Surfaces:** package root

**Usage**

```ts
simplexLink(complex: SimplicialComplex, face: Simplex): SimplicialComplex
```

**See Also:** [`barycentricSubdivision`](../a-r/barycentricSubdivision.md) · [`boundaryFaces`](../a-r/boundaryFaces.md) · [`closedStar`](../a-r/closedStar.md) · [`facetsOf`](../a-r/facetsOf.md) · [`simplexCone`](simplexCone.md) · [`simplicialComplex`](simplicialComplex.md) · [`simplicialEulerCharacteristic`](simplicialEulerCharacteristic.md) · [`simplicialJoin`](simplicialJoin.md)
<!-- END GENERATED -->

Find the part of the closed star disjoint from a given face. The link of a vertex in a triangulated surface without boundary is a cycle.

## Details

A simplex lies in the link if it is disjoint from the requested face and its union with that face belongs to the complex. In a triangulated closed surface the link of each vertex is a cycle.

## Examples

### Basic Examples

```ts
simplexLink(sphereComplex(2), [3]).levels[1].length; // => 3
```
