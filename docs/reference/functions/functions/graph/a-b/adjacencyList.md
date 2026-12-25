# adjacencyList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
adjacencyList(input: GraphInput): number[][]
adjacencyList(input: GraphInput, node: GraphNodeRef, distance?: number): number[]
adjacencyList(input: GraphInput, node?: GraphNodeRef, distance: number = 1): number[][] | number[]
```

**See Also:** [`addEdge`](addEdge.md) · [`addGraphNode`](addGraphNode.md) · [`addGraphVertex`](addGraphVertex.md) · [`adjacencyGraph`](adjacencyGraph.md) · [`annotationValue`](annotationValue.md) · [`booleanGraph`](booleanGraph.md) · [`directedGraph`](../d/directedGraph.md) · [`edgeAdd`](../e/edgeAdd.md)
<!-- END GENERATED -->

Return the adjacency list of a graph, or the neighbours of one vertex.

## Details

- `adjacencyList(g)` returns one list per vertex; a parallel edge is listed once and the lists are not sorted.
- `adjacencyList(g, v)` returns the neighbours of `v`; `adjacencyList(g, v, d)` returns the vertices at distance at most `d`.
- A neighbour listed twice in the graph appears once, so a multigraph and its simplification share the same adjacency list.
- `distance` must be a non-negative integer; a negative or fractional value throws.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
adjacencyList(g); // => [[1],[0,2],[1,3],[2,3]]
```

### Scope

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
adjacencyList(g, 1); // => [0,2]
adjacencyList(g, 0, 2); // => [1,2]
```

## See Also

[`adjacencyGraph`](adjacencyGraph.md), [`neighbors`](../m-o/neighbors.md), [`incidenceList`](../i-1/incidenceList.md).
