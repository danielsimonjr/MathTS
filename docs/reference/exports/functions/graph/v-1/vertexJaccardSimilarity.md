# vertexJaccardSimilarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-neighborhoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-neighborhoods.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexJaccardSimilarity(input: GraphInput): number[][]
vertexJaccardSimilarity(input: GraphInput, u: GraphNodeRef): number[]
vertexJaccardSimilarity(input: GraphInput, u: GraphNodeRef, v: GraphNodeRef): number
vertexJaccardSimilarity(input: GraphInput, u?: GraphNodeRef, v?: GraphNodeRef): number[][] | number[] | number
```

**See Also:** [`isWeaklyConnectedGraph`](../i-2/isWeaklyConnectedGraph.md) · [`neighborhoodGraph`](../m-o/neighborhoodGraph.md) · [`vertexComponent`](vertexComponent.md) · [`vertexCorrelationSimilarity`](vertexCorrelationSimilarity.md) · [`vertexCosineSimilarity`](vertexCosineSimilarity.md) · [`vertexDiceSimilarity`](vertexDiceSimilarity.md) · [`vertexInComponent`](vertexInComponent.md) · [`vertexInComponentGraph`](vertexInComponentGraph.md)
<!-- END GENERATED -->

Jaccard similarity of two vertices: their common neighbours over the vertices adjacent to either.

## Details

- Direction, loops and parallel edges are ignored.
- One vertex returns its similarity with every vertex, and two vertices return one number; no vertex returns the whole matrix.
- Reports `0` when neither vertex has a neighbour.
- Two leaves of a star report `1`, because their neighbour sets are equal.

## Examples

### Basic Examples

```ts
vertexJaccardSimilarity(starGraph(4), 1, 2); // => 1
vertexJaccardSimilarity(pathGraph(4), 0, 1); // => 0
```

## See Also

[`vertexDiceSimilarity`](vertexDiceSimilarity.md), [`vertexCosineSimilarity`](vertexCosineSimilarity.md), [`neighbors`](../m-o/neighbors.md).
