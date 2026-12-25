# neighborhoodGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-neighborhoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-neighborhoods.ts)

**Surfaces:** functions export

**Usage**

```ts
neighborhoodGraph(input: GraphInput, vertices: GraphNodeRef | readonly GraphNodeRef[], distance: NeighborhoodDistance = 1): Graph
```

**See Also:** [`isWeaklyConnectedGraph`](../i-2/isWeaklyConnectedGraph.md) · [`vertexComponent`](../v-1/vertexComponent.md) · [`vertexCorrelationSimilarity`](../v-1/vertexCorrelationSimilarity.md) · [`vertexCosineSimilarity`](../v-1/vertexCosineSimilarity.md) · [`vertexDiceSimilarity`](../v-1/vertexDiceSimilarity.md) · [`vertexInComponent`](../v-1/vertexInComponent.md) · [`vertexInComponentGraph`](../v-1/vertexInComponentGraph.md) · [`vertexJaccardSimilarity`](../v-1/vertexJaccardSimilarity.md)
<!-- END GENERATED -->

Subgraph on the vertices within a distance of the given vertices.

## Details

- The distance is read with the edges ignored in direction, and the result keeps the direction of the input.
- `distance` defaults to `1`; `[k]` selects exactly distance `k` instead of at most `k`.
- The result is an induced subgraph, so an edge to a vertex outside the set is absent.
- A distance of two on a four-cycle reaches every vertex.

## Examples

### Basic Examples

```ts
numNodes(neighborhoodGraph(cycleGraph(4), 0)); // => 3
numNodes(neighborhoodGraph(cycleGraph(4), 0, 2)); // => 4
```

## See Also

[`vertexComponent`](../v-1/vertexComponent.md), [`subgraph`](../s/subgraph.md), [`nearest`](nearest.md).
