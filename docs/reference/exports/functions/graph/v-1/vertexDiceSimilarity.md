# vertexDiceSimilarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-neighborhoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-neighborhoods.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexDiceSimilarity(input: GraphInput): number[][]
vertexDiceSimilarity(input: GraphInput, u: GraphNodeRef): number[]
vertexDiceSimilarity(input: GraphInput, u: GraphNodeRef, v: GraphNodeRef): number
vertexDiceSimilarity(input: GraphInput, u?: GraphNodeRef, v?: GraphNodeRef): number[][] | number[] | number
```

**See Also:** [`isWeaklyConnectedGraph`](../i-2/isWeaklyConnectedGraph.md) · [`neighborhoodGraph`](../m-o/neighborhoodGraph.md) · [`vertexComponent`](vertexComponent.md) · [`vertexCorrelationSimilarity`](vertexCorrelationSimilarity.md) · [`vertexCosineSimilarity`](vertexCosineSimilarity.md) · [`vertexInComponent`](vertexInComponent.md) · [`vertexInComponentGraph`](vertexInComponentGraph.md) · [`vertexJaccardSimilarity`](vertexJaccardSimilarity.md)
<!-- END GENERATED -->

Dice similarity of two vertices: twice their common neighbours over the sum of their degrees.

## Details

- Direction, loops and parallel edges are ignored.
- One vertex returns its similarity with every vertex, and two vertices return one number; no vertex returns the whole matrix.
- Reports `0` when neither vertex has a neighbour.
- Two leaves of a star share the center, so their value is `1`.

## Examples

### Basic Examples

```ts
vertexDiceSimilarity(starGraph(4), 1, 2); // => 1
vertexDiceSimilarity(pathGraph(4), 0, 1); // => 0
```

## See Also

[`vertexJaccardSimilarity`](vertexJaccardSimilarity.md), [`vertexCosineSimilarity`](vertexCosineSimilarity.md), [`vertexCorrelationSimilarity`](vertexCorrelationSimilarity.md).
