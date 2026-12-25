# vertexInComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-neighborhoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-neighborhoods.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexInComponent(input: GraphInput, vertices: GraphNodeRef | readonly GraphNodeRef[], distance: NeighborhoodDistance = Infinity): number[]
```

**See Also:** [`isWeaklyConnectedGraph`](../i-2/isWeaklyConnectedGraph.md) · [`neighborhoodGraph`](../m-o/neighborhoodGraph.md) · [`vertexComponent`](vertexComponent.md) · [`vertexCorrelationSimilarity`](vertexCorrelationSimilarity.md) · [`vertexCosineSimilarity`](vertexCosineSimilarity.md) · [`vertexDiceSimilarity`](vertexDiceSimilarity.md) · [`vertexInComponentGraph`](vertexInComponentGraph.md) · [`vertexJaccardSimilarity`](vertexJaccardSimilarity.md)
<!-- END GENERATED -->

Vertices from which the given vertices can be reached.

## Details

- Walks the edges backwards, so a source of the graph may be absent from the answer.
- Returns the vertex indices in ascending order, the given vertices included.
- `distance` bounds the distance, and `[k]` selects exactly distance `k` instead of at most `k`.
- At distance one only the direct predecessors are added.

## Examples

### Basic Examples

```ts
const d = digraph([0, 1, 2], [1, 2, 3]);
vertexInComponent(d, 3, 1); // => [2,3]
```

## See Also

[`vertexOutComponent`](vertexOutComponent.md), [`vertexComponent`](vertexComponent.md), [`vertexInComponentGraph`](vertexInComponentGraph.md).
