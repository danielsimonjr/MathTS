# facetsOf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/complex.ts)

**Surfaces:** package root

**Usage**

```ts
facetsOf(complex: SimplicialComplex): Simplex[]
```

**See Also:** [`barycentricSubdivision`](barycentricSubdivision.md) · [`boundaryFaces`](boundaryFaces.md) · [`closedStar`](closedStar.md) · [`simplexCone`](../s-v/simplexCone.md) · [`simplexLink`](../s-v/simplexLink.md) · [`simplicialComplex`](../s-v/simplicialComplex.md) · [`simplicialEulerCharacteristic`](../s-v/simplicialEulerCharacteristic.md) · [`simplicialJoin`](../s-v/simplicialJoin.md)
<!-- END GENERATED -->

List all maximal faces, including isolated vertices.

## Details

A face is maximal when no larger face contains it. In a complex with components of different dimensions, looking only at the highest nonempty level can miss facets.

## Examples

### Basic Examples

```ts
facetsOf(simplicialComplex([[0], [1, 2], [2]])); // => [[0],[1,2]]
```
