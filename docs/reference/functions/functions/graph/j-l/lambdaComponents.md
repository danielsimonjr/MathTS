# lambdaComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cuts-connectivity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cuts-connectivity.ts)

**Surfaces:** functions export

**Usage**

```ts
lambdaComponents(input: GraphInput, vertices?: readonly GraphNodeRef[]): number[][]
```

**See Also:** [`findEdgeCut`](../f-1/findEdgeCut.md) · [`findEdgeIndependentPaths`](../f-1/findEdgeIndependentPaths.md) · [`findVertexCut`](../f-1/findVertexCut.md) · [`findVertexIndependentPaths`](../f-1/findVertexIndependentPaths.md) · [`isKEdgeConnectedGraph`](../i-2/isKEdgeConnectedGraph.md) · [`isKVertexConnectedGraph`](../i-2/isKVertexConnectedGraph.md) · [`kCoreComponents`](kCoreComponents.md) · [`kEdgeConnectedComponents`](kEdgeConnectedComponents.md)
<!-- END GENERATED -->

Lambda components, also called lambda sets.

## Details

- A lambda set holds vertex sets in which every two vertices are joined by more edge-disjoint paths than an inside vertex and an outside vertex are.
- In a directed graph the smaller of the two directions counts, and parallel edges count separately.
- Lambda sets are nested or disjoint, so a connected graph is one lambda set.
- `vertices` restricts the output to the sets that contain one of the given vertices.

## Examples

### Basic Examples

```ts
lambdaComponents(cycleGraph(4)); // => [[0,1,2,3]]
```

## See Also

[`luccioSamiComponents`](luccioSamiComponents.md), [`kEdgeConnectedComponents`](kEdgeConnectedComponents.md), [`edgeConnectivity`](../e/edgeConnectivity.md).
