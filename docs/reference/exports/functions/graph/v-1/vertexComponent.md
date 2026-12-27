# vertexComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-neighborhoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-neighborhoods.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexComponent(input: GraphInput, vertices: GraphNodeRef | readonly GraphNodeRef[], distance: NeighborhoodDistance = Infinity): number[]
```

**See Also:** [`isWeaklyConnectedGraph`](../i-2/isWeaklyConnectedGraph.md) · [`neighborhoodGraph`](../m-o/neighborhoodGraph.md) · [`vertexCorrelationSimilarity`](vertexCorrelationSimilarity.md) · [`vertexCosineSimilarity`](vertexCosineSimilarity.md) · [`vertexDiceSimilarity`](vertexDiceSimilarity.md) · [`vertexInComponent`](vertexInComponent.md) · [`vertexInComponentGraph`](vertexInComponentGraph.md) · [`vertexJaccardSimilarity`](vertexJaccardSimilarity.md)
<!-- END GENERATED -->

Vertices in the weakly connected component of the given vertices.

## Details

- Direction is ignored, and the given vertices are included in the answer.
- Returns the vertex indices in ascending order.
- `distance` bounds the distance, and `[k]` selects exactly distance `k` instead of at most `k`.
- The default distance is `Infinity`, so the whole component is returned.

## Examples

### Basic Examples

```ts
vertexComponent(cycleGraph(4), 0); // => [0,1,2,3]
vertexComponent(pathGraph(4), 1, 1); // => [0,1,2]
```

## See Also

[`vertexOutComponent`](vertexOutComponent.md), [`vertexInComponent`](vertexInComponent.md), [`neighborhoodGraph`](../m-o/neighborhoodGraph.md).
