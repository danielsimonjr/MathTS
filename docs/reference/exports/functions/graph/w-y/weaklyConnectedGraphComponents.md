# weaklyConnectedGraphComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-neighborhoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-neighborhoods.ts)

**Surfaces:** functions export

**Usage**

```ts
weaklyConnectedGraphComponents(input: GraphInput): Graph[]
```

**See Also:** [`isWeaklyConnectedGraph`](../i-2/isWeaklyConnectedGraph.md) · [`neighborhoodGraph`](../m-o/neighborhoodGraph.md) · [`vertexComponent`](../v-1/vertexComponent.md) · [`vertexCorrelationSimilarity`](../v-1/vertexCorrelationSimilarity.md) · [`vertexCosineSimilarity`](../v-1/vertexCosineSimilarity.md) · [`vertexDiceSimilarity`](../v-1/vertexDiceSimilarity.md) · [`vertexInComponent`](../v-1/vertexInComponent.md) · [`vertexInComponentGraph`](../v-1/vertexInComponentGraph.md)
<!-- END GENERATED -->

Weakly connected components, as graphs.

## Details

- Direction is ignored, so a directed graph is split by its underlying undirected components.
- Each component is an induced subgraph, and the components come back largest first.
- [`connectedGraphComponents`](../c/connectedGraphComponents.md) splits a directed graph into strongly connected components instead.
- A graph with four vertices and one edge gives three components.

## Examples

### Basic Examples

```ts
const g = graph({ edges: [{ from: 0, to: 1 }], numNodes: 4 });
weaklyConnectedGraphComponents(g).length; // => 3
```

## See Also

[`isWeaklyConnectedGraph`](../i-2/isWeaklyConnectedGraph.md), [`connectedGraphComponents`](../c/connectedGraphComponents.md), [`csgraphConnectedComponents`](../c/csgraphConnectedComponents.md).
