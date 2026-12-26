# sphereComplex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/complex.ts)

**Surfaces:** package root

**Usage**

```ts
sphereComplex(n: number): SimplicialComplex
```

**See Also:** [`barycentricSubdivision`](../a-r/barycentricSubdivision.md) · [`boundaryFaces`](../a-r/boundaryFaces.md) · [`closedStar`](../a-r/closedStar.md) · [`facetsOf`](../a-r/facetsOf.md) · [`simplexCone`](simplexCone.md) · [`simplexLink`](simplexLink.md) · [`simplicialComplex`](simplicialComplex.md) · [`simplicialEulerCharacteristic`](simplicialEulerCharacteristic.md)
<!-- END GENERATED -->

Construct the boundary of a simplex one dimension higher.

## Details

The input is an integer from 0 through 12. An n-sphere uses n + 2 vertices and all nonempty proper subsets of those vertices. Explicit boundary matrices can exceed the chain rank limit even when the complex itself fits.

## Examples

### Basic Examples

```ts
sphereComplex(2).levels.map((level) => level.length); // => [4,6,4]
```
