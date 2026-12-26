# simplicialEulerCharacteristic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://www.npmjs.com/package/@danielsimonjr/mathts-topology)

**Source:** [`topology/src/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/complex.ts)

**Surfaces:** package root

**Usage**

```ts
simplicialEulerCharacteristic(complex: SimplicialComplex): number
```

**See Also:** [`barycentricSubdivision`](../a-r/barycentricSubdivision.md) · [`boundaryFaces`](../a-r/boundaryFaces.md) · [`closedStar`](../a-r/closedStar.md) · [`facetsOf`](../a-r/facetsOf.md) · [`simplexCone`](simplexCone.md) · [`simplexLink`](simplexLink.md) · [`simplicialComplex`](simplicialComplex.md) · [`simplicialJoin`](simplicialJoin.md)
<!-- END GENERATED -->

Count even-dimensional faces and subtract the number of odd-dimensional faces.

## Examples

### Basic Examples

```ts
simplicialEulerCharacteristic(sphereComplex(2)); // => 2
```
