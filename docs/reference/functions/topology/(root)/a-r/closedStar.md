# closedStar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/complex.ts)

**Surfaces:** package root

**Usage**

```ts
closedStar(complex: SimplicialComplex, face: Simplex): SimplicialComplex
```

**See Also:** [`barycentricSubdivision`](barycentricSubdivision.md) · [`boundaryFaces`](boundaryFaces.md) · [`facetsOf`](facetsOf.md) · [`simplexCone`](../s-v/simplexCone.md) · [`simplexLink`](../s-v/simplexLink.md) · [`simplicialComplex`](../s-v/simplicialComplex.md) · [`simplicialEulerCharacteristic`](../s-v/simplicialEulerCharacteristic.md) · [`simplicialJoin`](../s-v/simplicialJoin.md)
<!-- END GENERATED -->

Collect the simplices incident to a given face and every subface of those simplices.

## Details

The requested face must occur in the complex. Its closed star includes faces that do not themselves contain the requested face. Asking for the empty face returns the full complex.

## Examples

### Basic Examples

```ts
closedStar(sphereComplex(2), [3]).levels[2].length; // => 3
```
