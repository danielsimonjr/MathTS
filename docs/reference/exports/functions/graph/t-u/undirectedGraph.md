# undirectedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/graph-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/graph-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
undirectedGraph(input: GraphInput, options: UndirectedGraphOptions = {}): Graph
```

**See Also:** [`isMixedGraph`](../i-2/isMixedGraph.md) · [`isPathGraph`](../i-2/isPathGraph.md) · [`isSimpleGraph`](../i-2/isSimpleGraph.md) · [`isTreeGraph`](../i-2/isTreeGraph.md) · [`isUndirectedGraph`](../i-2/isUndirectedGraph.md) · [`reverseGraph`](../p-r/reverseGraph.md) · [`simpleGraph`](../s/simpleGraph.md) · [`transitiveClosureGraph`](transitiveClosureGraph.md)
<!-- END GENERATED -->

Undirected version of a graph.

## Details

- An arc `u` → `v` whose opposite is absent becomes an undirected edge; `options` selects the treatment of opposite arcs.
- An undirected input comes back unchanged.
- The vertex set and the weights are kept.
- A two-cycle therefore gives one undirected edge.

## Examples

### Basic Examples

```ts
isDirectedGraph(undirectedGraph(digraph([0, 1], [1, 0]))); // => false
numEdges(undirectedGraph(digraph([0, 1], [1, 0]))); // => 1
```

## See Also

[`directedGraph`](../d/directedGraph.md), [`isUndirectedGraph`](../i-2/isUndirectedGraph.md), [`graph`](../g-1/graph.md).
