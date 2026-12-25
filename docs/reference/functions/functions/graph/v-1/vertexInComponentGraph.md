# vertexInComponentGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-neighborhoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-neighborhoods.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexInComponentGraph(input: GraphInput, vertices: GraphNodeRef | readonly GraphNodeRef[], distance: NeighborhoodDistance = Infinity): Graph
```

**See Also:** [`isWeaklyConnectedGraph`](../i-2/isWeaklyConnectedGraph.md) · [`neighborhoodGraph`](../m-o/neighborhoodGraph.md) · [`vertexComponent`](vertexComponent.md) · [`vertexCorrelationSimilarity`](vertexCorrelationSimilarity.md) · [`vertexCosineSimilarity`](vertexCosineSimilarity.md) · [`vertexDiceSimilarity`](vertexDiceSimilarity.md) · [`vertexInComponent`](vertexInComponent.md) · [`vertexJaccardSimilarity`](vertexJaccardSimilarity.md)
<!-- END GENERATED -->

Subgraph on the vertices from which the given vertices can be reached.

## Details

- The vertex set is the one of [`vertexInComponent`](vertexInComponent.md), and the edges among them are kept.
- `distance` bounds the distance, and `[k]` selects exactly distance `k`.
- The result is an induced subgraph, so an edge to a vertex outside the set is absent.

## Examples

### Basic Examples

```ts
const d = digraph([0, 1, 2], [1, 2, 3]);
numNodes(vertexInComponentGraph(d, 3)); // => 4
```

## See Also

[`vertexInComponent`](vertexInComponent.md), [`vertexOutComponentGraph`](vertexOutComponentGraph.md), [`subgraph`](../s/subgraph.md).
