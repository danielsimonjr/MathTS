# isDirectedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
isDirectedGraph(input: GraphInput): boolean
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Test whether a graph or a matrix represents a directed graph (Mathematica `DirectedGraphQ`).

## Details

- For a graph object the test reads the stored `directed` flag.
- For a square matrix the test is `true` when the matrix is not symmetric.
- A non-square input throws, because it cannot be an adjacency matrix.

## Examples

### Basic Examples

```ts
isDirectedGraph(digraph([0], [1])); // => true
isDirectedGraph(graph([0, 1], [1, 0])); // => false
```

## See Also

[`digraph`](../d/digraph.md), [`graph`](../g-1/graph.md), [`isGraph`](isGraph.md).
