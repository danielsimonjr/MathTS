# weightedAdjacencyMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/graph-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/graph-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
weightedAdjacencyMatrix(input: GraphInput, aggregation: EdgeAggregation = 'sum'): number[][]
```

**See Also:** [`isMixedGraph`](../i-2/isMixedGraph.md) · [`isPathGraph`](../i-2/isPathGraph.md) · [`isSimpleGraph`](../i-2/isSimpleGraph.md) · [`isTreeGraph`](../i-2/isTreeGraph.md) · [`isUndirectedGraph`](../i-2/isUndirectedGraph.md) · [`reverseGraph`](../p-r/reverseGraph.md) · [`simpleGraph`](../s/simpleGraph.md) · [`transitiveClosureGraph`](../t-u/transitiveClosureGraph.md)
<!-- END GENERATED -->

Matrix of edge weights.

## Details

- Returns the `n` by `n` matrix, with `0` where no edge runs.
- `aggregation` combines the weights of parallel edges and defaults to `'sum'`.
- A single edge of weight one therefore gives a `1` in both symmetric positions.
- [`weightedAdjacencyGraph`](weightedAdjacencyGraph.md) reads the matrix back.

## Examples

### Basic Examples

```ts
weightedAdjacencyMatrix(pathGraph(2)); // => [[0,1],[1,0]]
```

## See Also

[`weightedAdjacencyGraph`](weightedAdjacencyGraph.md), [`adjacencyGraph`](../a-b/adjacencyGraph.md), [`edgeWeight`](../e/edgeWeight.md).
