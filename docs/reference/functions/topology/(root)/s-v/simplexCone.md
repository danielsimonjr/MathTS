# simplexCone

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/complex.ts)

**Surfaces:** package root

**Usage**

```ts
simplexCone(complex: SimplicialComplex, apex: number): SimplicialComplex
```

**See Also:** [`barycentricSubdivision`](../a-r/barycentricSubdivision.md) · [`boundaryFaces`](../a-r/boundaryFaces.md) · [`closedStar`](../a-r/closedStar.md) · [`facetsOf`](../a-r/facetsOf.md) · [`simplexLink`](simplexLink.md) · [`simplicialComplex`](simplicialComplex.md) · [`simplicialEulerCharacteristic`](simplicialEulerCharacteristic.md) · [`simplicialJoin`](simplicialJoin.md)
<!-- END GENERATED -->

Join the base to a fresh vertex. A cone on a circle is a disk.

## Details

The apex must have a new vertex label. Every original facet extends to a facet containing the apex. For a nonempty base the resulting space contracts to this vertex.

## Examples

### Basic Examples

```ts
simplexCone(sphereComplex(1), 3).levels[2].length; // => 3
```
