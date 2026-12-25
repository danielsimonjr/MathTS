# adjacencyGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
adjacencyGraph(adjInput: NativeMatrixInput<number[][]>, options: AdjacencyGraphOptions = {}): Graph
```

**See Also:** [`addEdge`](addEdge.md) · [`addGraphNode`](addGraphNode.md) · [`addGraphVertex`](addGraphVertex.md) · [`adjacencyList`](adjacencyList.md) · [`annotationValue`](annotationValue.md) · [`booleanGraph`](booleanGraph.md) · [`directedGraph`](../d/directedGraph.md) · [`edgeAdd`](../e/edgeAdd.md)
<!-- END GENERATED -->

Construct a graph from a square adjacency matrix (Mathematica `AdjacencyGraph`).

## Details

- A symmetric matrix gives an undirected [`graph`](../g-1/graph.md); an asymmetric matrix gives a [`digraph`](../d/digraph.md). `options.directed` overrides the choice.
- `options.weighted` defaults to `true`; set it to `false` to read every non-zero entry as the weight `1`.
- The vertex count is the matrix dimension and the entry at row `i`, column `j` is the weight of the edge `i` → `j`.
- `options.nodeNames` and `options.annotations` label the vertices.

## Examples

### Basic Examples

```ts
const a = [
  [0, 1],
  [1, 0],
];
const g = adjacencyGraph(a);
numNodes(g); // => 2
numEdges(g); // => 1
isDirectedGraph(g); // => false
```

## See Also

[`graph`](../g-1/graph.md), [`digraph`](../d/digraph.md), [`adjacencyList`](adjacencyList.md), [`incidence`](../i-1/incidence.md).
