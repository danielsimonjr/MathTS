# reverseGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/graph-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/graph-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
reverseGraph(input: GraphInput): Graph
```

**See Also:** [`isMixedGraph`](../i-2/isMixedGraph.md) · [`isPathGraph`](../i-2/isPathGraph.md) · [`isSimpleGraph`](../i-2/isSimpleGraph.md) · [`isTreeGraph`](../i-2/isTreeGraph.md) · [`isUndirectedGraph`](../i-2/isUndirectedGraph.md) · [`simpleGraph`](../s/simpleGraph.md) · [`transitiveClosureGraph`](../t-u/transitiveClosureGraph.md) · [`transitiveReductionGraph`](../t-u/transitiveReductionGraph.md)
<!-- END GENERATED -->

Reverse every edge of a directed graph.

## Details

- Each arc `u` → `v` becomes `v` → `u`, and the edge order is kept.
- An undirected graph comes back unchanged, because it already runs both ways.
- [`flipEdge`](../f-1/flipEdge.md) reverses a selected subset instead.

## Examples

### Basic Examples

```ts
reverseGraph(digraph([0, 1], [1, 2])).edges.map((e) => [e.from, e.to]); // => [[1,0],[2,1]]
numEdges(reverseGraph(digraph([0, 1], [1, 2]))); // => 2
```

## See Also

[`flipEdge`](../f-1/flipEdge.md), [`digraph`](../d/digraph.md), [`undirectedGraph`](../t-u/undirectedGraph.md).
