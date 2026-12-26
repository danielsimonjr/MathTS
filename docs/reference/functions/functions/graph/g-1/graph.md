# graph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-object.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-object.ts)

**Surfaces:** functions export

**Usage**

```ts
graph(): Graph
graph(n: number, optionsOrNames?: GraphConstructOptions | readonly string[]): Graph
graph(spec: GraphSpec): Graph
graph(edges: readonly GraphEdgeInput[], options?: GraphConstructOptions): Graph
graph(adj: NativeMatrixInput<number[][]>, optionsOrNames?: GraphConstructOptions | readonly string[]): Graph
graph(s: readonly GraphNodeRef[], t: readonly GraphNodeRef[], weights?: number | readonly number[], numNodesOrNames?: number | readonly string[] | GraphConstructOptions, options?: GraphConstructOptions): Graph
graph(existing: GraphLike): Graph
```

**See Also:** [`digraph`](../d/digraph.md) · [`directedEdge`](../d/directedEdge.md)
<!-- END GENERATED -->

Construct an immutable undirected graph (MATLAB `graph`, Mathematica `Graph`).

## Details

- Supported call forms: `graph()` gives the empty graph, `graph(n)` an edgeless graph on `n` vertices, `graph(adj)` reads a symmetric adjacency matrix, `graph(s, t, weights?, numNodes?)` reads parallel endpoint arrays, `graph(edges)` reads `{ from, to, weight?, capacity?, attributes? }` objects, and `graph(spec)` reads `{ edges, numNodes, nodeNames, nodes, annotations, omitSelfLoops }`.
- A symmetric pair in an adjacency matrix adds one edge; the edge-array form stores one edge per element, so a repeated or reversed endpoint pair becomes a parallel edge that [`isMultigraph`](../i-2/isMultigraph.md) reports.
- The graph object carries the immutable fields `isGraph`, `directed`, `nodes`, `edges` and `annotations`; the accessors such as [`numNodes`](../m-o/numNodes.md) and [`edgeList`](../e/edgeList.md) read them.
- Every edge stores a weight that defaults to `1`, and a node or edge may carry an attribute record.
- The result satisfies [`isGraph`](../i-1/isGraph.md); `directed` is `false`.

## Examples

### Basic Examples

```ts
const g = graph(4);
numNodes(g); // => 4
numEdges(g); // => 0
```

### Scope

```ts
const g = graph([0, 1, 2], [1, 2, 0]);
numNodes(g); // => 3
numEdges(g); // => 3
isDirectedGraph(g); // => false
```

### Options

Discard loops while preserving repeated undirected edges and an isolated vertex.

```ts
const g = graph({
  numNodes: 3,
  edges: [
    [0, 1],
    [1, 0],
    [2, 2],
  ],
  omitSelfLoops: true,
});
numNodes(g); // => 3
numEdges(g); // => 2
isMultigraph(g); // => true
```

## See Also

[`digraph`](../d/digraph.md), [`numNodes`](../m-o/numNodes.md), [`numEdges`](../m-o/numEdges.md), [`edgeList`](../e/edgeList.md).
