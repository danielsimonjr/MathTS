# vertexCorrelationSimilarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-neighborhoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-neighborhoods.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexCorrelationSimilarity(input: GraphInput): number[][]
vertexCorrelationSimilarity(input: GraphInput, u: GraphNodeRef): number[]
vertexCorrelationSimilarity(input: GraphInput, u: GraphNodeRef, v: GraphNodeRef): number
vertexCorrelationSimilarity(input: GraphInput, u?: GraphNodeRef, v?: GraphNodeRef): number[][] | number[] | number
```

**See Also:** [`isWeaklyConnectedGraph`](../i-2/isWeaklyConnectedGraph.md) · [`neighborhoodGraph`](../m-o/neighborhoodGraph.md) · [`vertexComponent`](vertexComponent.md) · [`vertexCosineSimilarity`](vertexCosineSimilarity.md) · [`vertexDiceSimilarity`](vertexDiceSimilarity.md) · [`vertexInComponent`](vertexInComponent.md) · [`vertexInComponentGraph`](vertexInComponentGraph.md) · [`vertexJaccardSimilarity`](vertexJaccardSimilarity.md)
<!-- END GENERATED -->

Pearson correlation of the adjacency rows of two vertices.

## Details

- The rows are the unweighted adjacency rows, and for a directed graph the edges that leave a vertex.
- One vertex returns its similarity with every vertex, and two vertices return one number; no vertex returns the whole matrix.
- A constant row has no correlation, so the value is `1` for equal rows and `0` otherwise.
- Opposite vertices of a cycle have identical rows and adjacent vertices have disjoint rows.

## Examples

### Basic Examples

```ts
vertexCorrelationSimilarity(cycleGraph(4), 0, 2); // => 1
vertexCorrelationSimilarity(cycleGraph(4), 0, 1); // => -1
```

## See Also

[`vertexCosineSimilarity`](vertexCosineSimilarity.md), [`vertexJaccardSimilarity`](vertexJaccardSimilarity.md), [`vertexDiceSimilarity`](vertexDiceSimilarity.md).
