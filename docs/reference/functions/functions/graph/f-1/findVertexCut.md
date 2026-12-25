# findVertexCut

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cuts-connectivity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cuts-connectivity.ts)

**Surfaces:** functions export

**Usage**

```ts
findVertexCut(input: GraphInput, s?: GraphNodeRef, t?: GraphNodeRef): number[]
```

**See Also:** [`findEdgeCut`](findEdgeCut.md) · [`findEdgeIndependentPaths`](findEdgeIndependentPaths.md) · [`findVertexIndependentPaths`](findVertexIndependentPaths.md) · [`isKEdgeConnectedGraph`](../i-2/isKEdgeConnectedGraph.md) · [`isKVertexConnectedGraph`](../i-2/isKVertexConnectedGraph.md) · [`kCoreComponents`](../j-l/kCoreComponents.md) · [`kEdgeConnectedComponents`](../j-l/kEdgeConnectedComponents.md) · [`kVertexConnectedComponents`](../j-l/kVertexConnectedComponents.md)
<!-- END GENERATED -->

Smallest vertex cut: a minimum set of vertices whose removal disconnects the graph.

## Details

- With `s` and `t`, the cut removes every path from `s` to `t`; without them it disconnects the whole graph.
- Returns ascending vertex indices, and `[]` when the graph is already disconnected.
- No vertex set separates two adjacent vertices, so that call throws `RangeError`.
- A complete graph has no separating set; the first `n - 1` vertices are returned, which agrees with its connectivity `n - 1`.

## Examples

### Basic Examples

```ts
findVertexCut(starGraph(5)); // => [0]
```

## See Also

[`findEdgeCut`](findEdgeCut.md), [`vertexConnectivity`](../v-1/vertexConnectivity.md), [`findVertexIndependentPaths`](findVertexIndependentPaths.md).
