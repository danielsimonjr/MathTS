# addEdge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
addEdge(input: GraphInput, sOrEdges: GraphNodeRef | readonly GraphNodeRef[] | readonly GraphEdgeInput[], t?: GraphNodeRef | readonly GraphNodeRef[], weight?: number | readonly number[], attributes?: Readonly<Record<string, unknown>>): Graph
```

**See Also:** [`addGraphNode`](addGraphNode.md) · [`addGraphVertex`](addGraphVertex.md) · [`adjacencyGraph`](adjacencyGraph.md) · [`adjacencyList`](adjacencyList.md) · [`annotationValue`](annotationValue.md) · [`booleanGraph`](booleanGraph.md) · [`directedGraph`](../d/directedGraph.md) · [`edgeAdd`](../e/edgeAdd.md)
<!-- END GENERATED -->

Return a new undirected graph with edges added (MATLAB `addedge`).

## Details

- `addEdge(g, s, t, weight?, attributes?)` adds the edges `s[i]`–`t[i]`; a scalar `s` and `t` add one edge.
- `addEdge(g, edges)` accepts an array of `{ from, to, weight?, capacity?, attributes? }` objects or `[u, v, w?]` tuples.
- The input graph is not modified: the call returns a new graph, and the new endpoints extend the vertex count when an index or a name is new.
- A repeated endpoint pair becomes a parallel edge, so the result may be a multigraph.

## Examples

### Basic Examples

```ts
const g = graph([0], [1]);
numEdges(g); // => 1
numEdges(addEdge(g, [1], [2])); // => 2
```

### Scope

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
numEdges(g); // => 5
numEdges(addEdge(g, [0], [3])); // => 6
```

## See Also

[`edgeAdd`](../e/edgeAdd.md), [`addGraphNode`](addGraphNode.md), [`rmEdge`](../p-r/rmEdge.md).
