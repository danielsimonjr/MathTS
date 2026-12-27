# vertexConnectivity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cuts-connectivity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cuts-connectivity.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexConnectivity(input: GraphInput, s?: GraphNodeRef, t?: GraphNodeRef): number
```

**See Also:** [`findEdgeCut`](../f-1/findEdgeCut.md) · [`findEdgeIndependentPaths`](../f-1/findEdgeIndependentPaths.md) · [`findVertexCut`](../f-1/findVertexCut.md) · [`findVertexIndependentPaths`](../f-1/findVertexIndependentPaths.md) · [`isKEdgeConnectedGraph`](../i-2/isKEdgeConnectedGraph.md) · [`isKVertexConnectedGraph`](../i-2/isKVertexConnectedGraph.md) · [`kCoreComponents`](../j-l/kCoreComponents.md) · [`kEdgeConnectedComponents`](../j-l/kEdgeConnectedComponents.md)
<!-- END GENERATED -->

Vertex connectivity: the smallest number of vertices whose removal disconnects the graph.

## Details

- Without `s` and `t` the value is the smallest separating set; it is `0` for a disconnected graph and `n - 1` for a complete one.
- With `s` and `t` the value is the largest number of paths from `s` to `t` that share no inner vertex, which by Menger's theorem equals the smallest `s`-`t` vertex cut.
- A direct edge between `s` and `t` counts as one path.
- A cycle reports `2`, a star `1`, and a complete graph on four vertices `3`.

## Examples

### Basic Examples

```ts
vertexConnectivity(cycleGraph(4)); // => 2
vertexConnectivity(completeGraph(4)); // => 3
vertexConnectivity(starGraph(5)); // => 1
```

## See Also

[`edgeConnectivity`](../e/edgeConnectivity.md), [`findVertexCut`](../f-1/findVertexCut.md), [`isKVertexConnectedGraph`](../i-2/isKVertexConnectedGraph.md).
