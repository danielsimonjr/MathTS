# findEdgeCut

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cuts-connectivity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cuts-connectivity.ts)

**Surfaces:** functions export

**Usage**

```ts
findEdgeCut(input: GraphInput, options?: EdgeCutOptions): EdgePair[]
findEdgeCut(input: GraphInput, s: GraphNodeRef, t: GraphNodeRef, options?: EdgeCutOptions): EdgePair[]
findEdgeCut(input: GraphInput, s?: GraphNodeRef | EdgeCutOptions, t?: GraphNodeRef, options?: EdgeCutOptions): EdgePair[]
```

**See Also:** [`findEdgeIndependentPaths`](findEdgeIndependentPaths.md) · [`findVertexCut`](findVertexCut.md) · [`findVertexIndependentPaths`](findVertexIndependentPaths.md) · [`isKEdgeConnectedGraph`](../i-2/isKEdgeConnectedGraph.md) · [`isKVertexConnectedGraph`](../i-2/isKVertexConnectedGraph.md) · [`kCoreComponents`](../j-l/kCoreComponents.md) · [`kEdgeConnectedComponents`](../j-l/kEdgeConnectedComponents.md) · [`kVertexConnectedComponents`](../j-l/kVertexConnectedComponents.md)
<!-- END GENERATED -->

Smallest edge cut: the edges of minimum total weight whose removal disconnects the graph.

## Details

- With `s` and `t`, the cut removes every path from `s` to `t`; without them it disconnects the whole graph.
- A directed graph counts as disconnected when it is no longer strongly connected.
- Returns one `[from, to]` pair per cut edge, and `[]` when the graph is already disconnected or has fewer than two vertices.
- A weighted cut with a negative edge weight throws `RangeError`.
- [`minCut`](../m-o/minCut.md) gives the cut value and the vertex partition; this function gives the edges.

## Examples

### Basic Examples

```ts
findEdgeCut(pathGraph(3)); // => [[0,1]]
findEdgeCut(starGraph(5)); // => [[0,1]]
```

## See Also

[`minCut`](../m-o/minCut.md), [`findVertexCut`](findVertexCut.md), [`edgeConnectivity`](../e/edgeConnectivity.md).
