# simplicialJoin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/complex.ts)

**Surfaces:** package root

**Usage**

```ts
simplicialJoin(a: SimplicialComplex, b: SimplicialComplex): SimplicialComplex
```

**See Also:** [`barycentricSubdivision`](../a-r/barycentricSubdivision.md) · [`boundaryFaces`](../a-r/boundaryFaces.md) · [`closedStar`](../a-r/closedStar.md) · [`facetsOf`](../a-r/facetsOf.md) · [`simplexCone`](simplexCone.md) · [`simplexLink`](simplexLink.md) · [`simplicialComplex`](simplicialComplex.md) · [`simplicialEulerCharacteristic`](simplicialEulerCharacteristic.md)
<!-- END GENERATED -->

Take unions of faces from two complexes with disjoint vertex labels.

## Details

Every facet of the result combines a facet of each input. For two nonempty inputs the resulting dimension is the sum of their dimensions plus one. The empty complex acts as the identity.

## Examples

### Basic Examples

```ts
simplicialJoin(sphereComplex(0), simplicialComplex([[2], [3]])).levels[1].length; // => 4
```
