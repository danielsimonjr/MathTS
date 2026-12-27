# isKVertexConnectedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cuts-connectivity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cuts-connectivity.ts)

**Surfaces:** functions export

**Usage**

```ts
isKVertexConnectedGraph(input: GraphInput, k: number): boolean
```

**See Also:** [`findEdgeCut`](../f-1/findEdgeCut.md) · [`findEdgeIndependentPaths`](../f-1/findEdgeIndependentPaths.md) · [`findVertexCut`](../f-1/findVertexCut.md) · [`findVertexIndependentPaths`](../f-1/findVertexIndependentPaths.md) · [`isKEdgeConnectedGraph`](isKEdgeConnectedGraph.md) · [`kCoreComponents`](../j-l/kCoreComponents.md) · [`kEdgeConnectedComponents`](../j-l/kEdgeConnectedComponents.md) · [`kVertexConnectedComponents`](../j-l/kVertexConnectedComponents.md)
<!-- END GENERATED -->

Test whether a graph survives the removal of any `k - 1` vertices.

## Details

- Reports `true` when the vertex connectivity is at least `k`, which also needs more than `k` vertices.
- `k` must be a positive integer.
- Every cycle of length four or more is 2-vertex-connected and every path is not.
- A complete graph on `n` vertices has connectivity `n - 1`.

## Examples

### Basic Examples

```ts
isKVertexConnectedGraph(cycleGraph(4), 2); // => true
isKVertexConnectedGraph(pathGraph(4), 2); // => false
```

## See Also

[`vertexConnectivity`](../v-1/vertexConnectivity.md), [`isKEdgeConnectedGraph`](isKEdgeConnectedGraph.md), [`biconnectedComponents`](../a-b/biconnectedComponents.md).
