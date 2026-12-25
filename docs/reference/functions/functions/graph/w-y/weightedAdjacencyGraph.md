# weightedAdjacencyGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/graph-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/graph-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
weightedAdjacencyGraph(matrix: NativeMatrixInput<number[][]>, options: WeightedAdjacencyGraphOptions = {}): Graph
```

**See Also:** [`isMixedGraph`](../i-2/isMixedGraph.md) · [`isPathGraph`](../i-2/isPathGraph.md) · [`isSimpleGraph`](../i-2/isSimpleGraph.md) · [`isTreeGraph`](../i-2/isTreeGraph.md) · [`isUndirectedGraph`](../i-2/isUndirectedGraph.md) · [`reverseGraph`](../p-r/reverseGraph.md) · [`simpleGraph`](../s/simpleGraph.md) · [`transitiveClosureGraph`](../t-u/transitiveClosureGraph.md)
<!-- END GENERATED -->

Graph from a matrix of edge weights.

## Details

- An entry of `Infinity` means no edge; `options` sets the direction, the vertex names and the meaning of `0`.
- A weight of `3` between two vertices comes back as an edge of weight `3`.
- The default reading follows the symmetry of the matrix, so a symmetric matrix gives an undirected graph.
- [`weightedAdjacencyMatrix`](weightedAdjacencyMatrix.md) is the inverse.

## Examples

### Basic Examples

```ts
weightedAdjacencyGraph([
  [Infinity, 3],
  [3, Infinity],
]).edges[0].weight; // => 3
```

## See Also

[`weightedAdjacencyMatrix`](weightedAdjacencyMatrix.md), [`adjacencyGraph`](../a-b/adjacencyGraph.md), [`edgeWeight`](../e/edgeWeight.md).
