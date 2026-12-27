# luccioSamiComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cuts-connectivity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cuts-connectivity.ts)

**Surfaces:** functions export

**Usage**

```ts
luccioSamiComponents(input: GraphInput): number[][]
```

**See Also:** [`findEdgeCut`](../f-1/findEdgeCut.md) · [`findEdgeIndependentPaths`](../f-1/findEdgeIndependentPaths.md) · [`findVertexCut`](../f-1/findVertexCut.md) · [`findVertexIndependentPaths`](../f-1/findVertexIndependentPaths.md) · [`isKEdgeConnectedGraph`](../i-2/isKEdgeConnectedGraph.md) · [`isKVertexConnectedGraph`](../i-2/isKVertexConnectedGraph.md) · [`kCoreComponents`](kCoreComponents.md) · [`kEdgeConnectedComponents`](kEdgeConnectedComponents.md)
<!-- END GENERATED -->

Luccio-Sami components, also called LS sets.

## Details

- An LS set is a vertex set in which every proper non-empty subset has more edges to the rest of the set than to the vertices outside it.
- Direction is ignored and parallel edges count separately.
- Every LS set is a lambda set, and LS sets are nested or disjoint; every set with at least two vertices is returned, largest first.
- A connected graph is one LS set.

## Examples

### Basic Examples

```ts
luccioSamiComponents(cycleGraph(4)); // => [[0,1,2,3]]
```

## See Also

[`lambdaComponents`](lambdaComponents.md), [`kEdgeConnectedComponents`](kEdgeConnectedComponents.md), [`edgeConnectivity`](../e/edgeConnectivity.md).
