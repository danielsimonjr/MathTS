# barycentricSubdivision

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/complex.ts)

**Surfaces:** package root

**Usage**

```ts
barycentricSubdivision(complex: SimplicialComplex): SimplicialComplex
```

**See Also:** [`boundaryFaces`](boundaryFaces.md) · [`closedStar`](closedStar.md) · [`facetsOf`](facetsOf.md) · [`simplexCone`](../s-v/simplexCone.md) · [`simplexLink`](../s-v/simplexLink.md) · [`simplicialComplex`](../s-v/simplicialComplex.md) · [`simplicialEulerCharacteristic`](../s-v/simplicialEulerCharacteristic.md) · [`simplicialJoin`](../s-v/simplicialJoin.md)
<!-- END GENERATED -->

Replace every nonempty face by a vertex and each chain of faces by a simplex.

## Details

New labels index `complex.levels.flat()` in order. Every original triangle gives six triangles, so repeated subdivisions can reach the limit of 16,384 faces quickly.

## Examples

### Basic Examples

```ts
barycentricSubdivision(sphereComplex(1)).levels[1].length; // => 6
```
