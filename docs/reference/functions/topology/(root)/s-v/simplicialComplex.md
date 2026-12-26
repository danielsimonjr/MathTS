# simplicialComplex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/complex.ts)

**Surfaces:** package root

**Usage**

```ts
simplicialComplex(facets: Iterable<Simplex>): SimplicialComplex
```

**See Also:** [`barycentricSubdivision`](../a-r/barycentricSubdivision.md) · [`boundaryFaces`](../a-r/boundaryFaces.md) · [`closedStar`](../a-r/closedStar.md) · [`facetsOf`](../a-r/facetsOf.md) · [`simplexCone`](simplexCone.md) · [`simplexLink`](simplexLink.md) · [`simplicialEulerCharacteristic`](simplicialEulerCharacteristic.md) · [`simplicialJoin`](simplicialJoin.md)
<!-- END GENERATED -->

Build every nonempty subface of a finite collection of facets. The vertex order is canonical.

## Details

Vertex labels must be distinct nonnegative safe integers within each facet. The construction sorts labels and removes duplicate faces. Entry k of `levels` contains faces with k + 1 vertices. Each facet may have at most 14 vertices.

## Examples

### Basic Examples

```ts
simplicialComplex([[2, 0, 1]]).levels.map((x) => x.length); // => [3,3,1]
```
