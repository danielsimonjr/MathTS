# dominatorVertexList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/biconnected-dominators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/biconnected-dominators.ts)

**Surfaces:** functions export

**Usage**

```ts
dominatorVertexList(input: GraphInput, root: GraphNodeRef): number[]
```

**See Also:** [`bcTree`](../a-b/bcTree.md) · [`biconnectedComponents`](../a-b/biconnectedComponents.md) · [`cycleBasis`](../c/cycleBasis.md) · [`dominatorTreeGraph`](dominatorTreeGraph.md) · [`matchPairs`](../m-o/matchPairs.md)
<!-- END GENERATED -->

Immediate dominator of every vertex of a directed graph, from one root.

## Details

- Returns an array whose entry `v` is the immediate dominator of `v`.
- The root is its own dominator, and an unreachable vertex reports `-1`.
- [`dominatorTreeGraph`](dominatorTreeGraph.md) renders the same relation as a graph.

## Examples

### Basic Examples

```ts
dominatorVertexList(digraph([0, 1, 0], [1, 2, 2]), 0); // => [0,0,0]
```

## See Also

[`dominatorTreeGraph`](dominatorTreeGraph.md), [`condensation`](../c/condensation.md).
