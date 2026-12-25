# treeGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
treeGraph(edges: readonly (GraphEdgeInput | readonly [GraphNodeRef, GraphNodeRef])[], options?: FamilyGraphOptions): Graph
treeGraph(vertices: readonly GraphNodeRef[], parents: readonly GraphNodeRef[], options?: FamilyGraphOptions): Graph
treeGraph(edges: readonly (GraphNodeRef | GraphEdgeInput | readonly [GraphNodeRef, GraphNodeRef])[], parentsOrOptions?: readonly GraphNodeRef[] | FamilyGraphOptions, options?: FamilyGraphOptions): Graph
```

**See Also:** [`expressionGraph`](../e/expressionGraph.md) · [`gridGraph`](../g-2/gridGraph.md) · [`hararyGraph`](../h/hararyGraph.md) · [`hypercubeGraph`](../h/hypercubeGraph.md) · [`incidenceGraph`](../i-1/incidenceGraph.md) · [`kirchhoffGraph`](../j-l/kirchhoffGraph.md) · [`knightTourGraph`](../j-l/knightTourGraph.md) · [`pathGraph`](../p-r/pathGraph.md)
<!-- END GENERATED -->

Tree graph, from its edges or from the parent of each vertex.

## Details

- The edge form takes a list of edges; the parent form takes the non-root vertices and, for each, its parent, so `treeGraph([1, 2, 3], [0, 0, 1])` gives the edges 0–1, 0–2 and 1–3.
- A name gets the index of its first appearance.
- A list that does not form exactly one tree throws `RangeError`.
- `options.directed: true` keeps the edge direction, which is parent to child in the parent form.

## Examples

### Basic Examples

```ts
const t = treeGraph([1, 2, 3], [0, 0, 1]);
numNodes(t); // => 4
numEdges(t); // => 3
```

## See Also

[`pathGraph`](../p-r/pathGraph.md), [`expressionGraph`](../e/expressionGraph.md), [`isTreeGraph`](../i-2/isTreeGraph.md).
