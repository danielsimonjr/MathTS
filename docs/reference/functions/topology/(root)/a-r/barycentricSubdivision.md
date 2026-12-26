# barycentricSubdivision

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://www.npmjs.com/package/@danielsimonjr/mathts-topology)

**Source:** [`topology/src/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/complex.ts)

**Surfaces:** package root

**Usage**

```ts
barycentricSubdivision(complex: SimplicialComplex): SimplicialComplex
```

**See Also:** [`boundaryFaces`](boundaryFaces.md) · [`closedStar`](closedStar.md) · [`facetsOf`](facetsOf.md) · [`simplexCone`](../s-v/simplexCone.md) · [`simplexLink`](../s-v/simplexLink.md) · [`simplicialComplex`](../s-v/simplicialComplex.md) · [`simplicialEulerCharacteristic`](../s-v/simplicialEulerCharacteristic.md) · [`simplicialJoin`](../s-v/simplicialJoin.md)
<!-- END GENERATED -->

Replace every nonempty face by a vertex and each chain of faces by a simplex.

## Examples

### Basic Examples

```ts
barycentricSubdivision(sphereComplex(1)).levels[1].length; // => 6
```
