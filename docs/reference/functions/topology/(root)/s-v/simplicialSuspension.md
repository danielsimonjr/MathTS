# simplicialSuspension

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://www.npmjs.com/package/@danielsimonjr/mathts-topology)

**Source:** [`topology/src/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/complex.ts)

**Surfaces:** package root

**Usage**

```ts
simplicialSuspension(complex: SimplicialComplex, a: number, b: number): SimplicialComplex
```

**See Also:** [`barycentricSubdivision`](../a-r/barycentricSubdivision.md) · [`boundaryFaces`](../a-r/boundaryFaces.md) · [`closedStar`](../a-r/closedStar.md) · [`facetsOf`](../a-r/facetsOf.md) · [`simplexCone`](simplexCone.md) · [`simplexLink`](simplexLink.md) · [`simplicialComplex`](simplicialComplex.md) · [`simplicialEulerCharacteristic`](simplicialEulerCharacteristic.md)
<!-- END GENERATED -->

Join with two isolated vertices. Suspending a circle gives a sphere.

## Examples

### Basic Examples

```ts
simplicialEulerCharacteristic(simplicialSuspension(sphereComplex(1), 3, 4)); // => 2
```
