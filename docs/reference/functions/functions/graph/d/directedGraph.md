# directedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
directedGraph(input: GraphInput, options: DirectedGraphOptions = {}): Digraph
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`edgeAdd`](../e/edgeAdd.md)
<!-- END GENERATED -->

Convert a graph, an adjacency matrix, or an edge list into a directed graph.

## Details

- `options.mode` selects the orientation: `'symmetric'` (default) replaces every undirected edge with both arcs, `'acyclic'` orients each edge from the lower to the higher vertex, and `'random'` orients each edge with the seeded RNG.
- An input that is already directed is returned unchanged under `'symmetric'`.
- `options.seed` or `options.rng` makes the `'random'` mode reproducible.

## Examples

### Basic Examples

```ts
const g = graph([0], [1]);
numEdges(g); // => 1
numEdges(directedGraph(g)); // => 2
isDirectedGraph(directedGraph(g)); // => true
```

## See Also

[`digraph`](digraph.md), [`graph`](../g-1/graph.md), [`reverseGraph`](../p-r/reverseGraph.md).
