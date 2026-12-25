# digraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-object.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-object.ts)

**Surfaces:** functions export

**Usage**

```ts
digraph(): Digraph
digraph(n: number, optionsOrNames?: GraphConstructOptions | readonly string[]): Digraph
digraph(spec: GraphSpec): Digraph
digraph(edges: readonly GraphEdgeInput[], options?: GraphConstructOptions): Digraph
digraph(adj: NativeMatrixInput<number[][]>, optionsOrNames?: GraphConstructOptions | readonly string[]): Digraph
digraph(s: readonly GraphNodeRef[], t: readonly GraphNodeRef[], weights?: number | readonly number[], numNodesOrNames?: number | readonly string[] | GraphConstructOptions, options?: GraphConstructOptions): Digraph
digraph(existing: GraphLike): Digraph
digraph(...args: unknown[]): Digraph
```

**See Also:** [`directedEdge`](directedEdge.md) · [`graph`](../g-1/graph.md)
<!-- END GENERATED -->

Construct an immutable directed graph (MATLAB `digraph`, Mathematica directed `Graph`).

## Details

- Accepts the same call forms as [`graph`](../g-1/graph.md): `digraph()`, `digraph(n)`, `digraph(adj)`, `digraph(s, t, weights?, numNodes?, options?)`, `digraph(edges)`, `digraph(spec)` and `digraph(existing)`.
- An adjacency matrix is read asymmetrically: the entry at row `i`, column `j` adds the single edge `i` → `j`.
- `s` and `t` hold the source and target endpoints of each edge, so the edge count equals the array length; a repeated pair is a parallel edge.
- The result satisfies [`isDirectedGraph`](../i-1/isDirectedGraph.md) and [`isGraph`](../i-1/isGraph.md).
- A vertex index must be a non-negative integer and a weight a finite number; any other value throws `TypeError` or `RangeError`.

## Examples

### Basic Examples

```ts
const d = digraph([0, 1, 1], [1, 2, 0]);
numNodes(d); // => 3
numEdges(d); // => 3
isDirectedGraph(d); // => true
```

### Scope

The adjacency matrix form keeps the row-to-column direction:

```ts
const a = [
  [0, 1],
  [0, 0],
];
const m = digraph(a);
numNodes(m); // => 2
numEdges(m); // => 1
```

## See Also

[`graph`](../g-1/graph.md), [`directedEdge`](directedEdge.md), [`addEdge`](../a-b/addEdge.md), [`isDirectedGraph`](../i-1/isDirectedGraph.md).
