# vertexOutComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-neighborhoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-neighborhoods.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexOutComponent(input: GraphInput, vertices: GraphNodeRef | readonly GraphNodeRef[], distance: NeighborhoodDistance = Infinity): number[]
```

**See Also:** [`isWeaklyConnectedGraph`](../i-2/isWeaklyConnectedGraph.md) · [`neighborhoodGraph`](../m-o/neighborhoodGraph.md) · [`vertexComponent`](vertexComponent.md) · [`vertexCorrelationSimilarity`](vertexCorrelationSimilarity.md) · [`vertexCosineSimilarity`](vertexCosineSimilarity.md) · [`vertexDiceSimilarity`](vertexDiceSimilarity.md) · [`vertexInComponent`](vertexInComponent.md) · [`vertexInComponentGraph`](vertexInComponentGraph.md)
<!-- END GENERATED -->

Vertices that can be reached from the given vertices.

## Details

- Walks the edges forwards, so a sink of the graph may be absent from the answer.
- Returns the vertex indices in ascending order, the given vertices included.
- `distance` bounds the distance, and `[k]` selects exactly distance `k` instead of at most `k`.
- At distance one only the direct successors are added.

## Examples

### Basic Examples

```ts
const d = digraph([0, 1, 2], [1, 2, 3]);
vertexOutComponent(d, 0, 1); // => [0,1]
```

## See Also

[`vertexInComponent`](vertexInComponent.md), [`vertexComponent`](vertexComponent.md), [`vertexOutComponentGraph`](vertexOutComponentGraph.md).
