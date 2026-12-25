# dominatorTreeGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/biconnected-dominators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/biconnected-dominators.ts)

**Surfaces:** functions export

**Usage**

```ts
dominatorTreeGraph(input: GraphInput, root: GraphNodeRef): Digraph
```

**See Also:** [`bcTree`](../a-b/bcTree.md) · [`biconnectedComponents`](../a-b/biconnectedComponents.md) · [`cycleBasis`](../c/cycleBasis.md) · [`dominatorVertexList`](dominatorVertexList.md) · [`matchPairs`](../m-o/matchPairs.md)
<!-- END GENERATED -->

Immediate dominator tree of a directed graph, rooted at one vertex.

## Details

- Returns a directed graph on the vertices reachable from `root`, with an edge `idom(v)` → `v` for every reachable vertex other than the root.
- Each vertex records its original index in `attributes.originalId`.
- Only reachable vertices appear, so the tree may hold fewer vertices than the input.
- [`dominatorVertexList`](dominatorVertexList.md) returns the same relation as an array.

## Examples

### Basic Examples

```ts
const t = dominatorTreeGraph(digraph([0, 1, 0], [1, 2, 2]), 0);
numNodes(t); // => 3
```

## See Also

[`dominatorVertexList`](dominatorVertexList.md), [`digraph`](digraph.md), [`condensation`](../c/condensation.md).
