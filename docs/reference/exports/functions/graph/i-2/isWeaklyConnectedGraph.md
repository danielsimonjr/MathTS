# isWeaklyConnectedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-neighborhoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-neighborhoods.ts)

**Surfaces:** functions export

**Usage**

```ts
isWeaklyConnectedGraph(input: GraphInput): boolean
```

**See Also:** [`neighborhoodGraph`](../m-o/neighborhoodGraph.md) · [`vertexComponent`](../v-1/vertexComponent.md) · [`vertexCorrelationSimilarity`](../v-1/vertexCorrelationSimilarity.md) · [`vertexCosineSimilarity`](../v-1/vertexCosineSimilarity.md) · [`vertexDiceSimilarity`](../v-1/vertexDiceSimilarity.md) · [`vertexInComponent`](../v-1/vertexInComponent.md) · [`vertexInComponentGraph`](../v-1/vertexInComponentGraph.md) · [`vertexJaccardSimilarity`](../v-1/vertexJaccardSimilarity.md)
<!-- END GENERATED -->

Test whether the underlying undirected graph is connected.

## Details

- Direction is ignored, so a directed graph that reaches every vertex when its edges are read both ways reports `true`.
- The graph without vertices reports `false`.
- [`connectedGraphComponents`](../c/connectedGraphComponents.md) returns the components themselves.

## Examples

### Basic Examples

```ts
isWeaklyConnectedGraph(pathGraph(4)); // => true
isWeaklyConnectedGraph(graph({ edges: [{ from: 0, to: 1 }], numNodes: 4 })); // => false
```

## See Also

[`weaklyConnectedGraphComponents`](../w-y/weaklyConnectedGraphComponents.md), [`connectedGraphComponents`](../c/connectedGraphComponents.md), [`isDirectedGraph`](../i-1/isDirectedGraph.md).
