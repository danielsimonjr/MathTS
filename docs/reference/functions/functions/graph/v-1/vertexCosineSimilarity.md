# vertexCosineSimilarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-neighborhoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-neighborhoods.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexCosineSimilarity(input: GraphInput): number[][]
vertexCosineSimilarity(input: GraphInput, u: GraphNodeRef): number[]
vertexCosineSimilarity(input: GraphInput, u: GraphNodeRef, v: GraphNodeRef): number
vertexCosineSimilarity(input: GraphInput, u?: GraphNodeRef, v?: GraphNodeRef): number[][] | number[] | number
```

**See Also:** [`isWeaklyConnectedGraph`](../i-2/isWeaklyConnectedGraph.md) · [`neighborhoodGraph`](../m-o/neighborhoodGraph.md) · [`vertexComponent`](vertexComponent.md) · [`vertexCorrelationSimilarity`](vertexCorrelationSimilarity.md) · [`vertexDiceSimilarity`](vertexDiceSimilarity.md) · [`vertexInComponent`](vertexInComponent.md) · [`vertexInComponentGraph`](vertexInComponentGraph.md) · [`vertexJaccardSimilarity`](vertexJaccardSimilarity.md)
<!-- END GENERATED -->

Cosine of the angle between the adjacency rows of two vertices.

## Details

- The rows are the unweighted adjacency rows, and for a directed graph the edges that leave a vertex.
- One vertex returns its similarity with every vertex, and two vertices return one number; no vertex returns the whole matrix.
- A zero row gives `0`, so an isolated vertex is similar to nothing.
- The opposite ends of a path of four report `0.7071067811865475`, because they share one neighbour.

## Examples

### Basic Examples

```ts
vertexCosineSimilarity(pathGraph(4), 0, 2); // => 0.7071067811865475
vertexCosineSimilarity(pathGraph(4), 0, 1); // => 0
```

## See Also

[`vertexCorrelationSimilarity`](vertexCorrelationSimilarity.md), [`vertexDiceSimilarity`](vertexDiceSimilarity.md), [`vertexJaccardSimilarity`](vertexJaccardSimilarity.md).
