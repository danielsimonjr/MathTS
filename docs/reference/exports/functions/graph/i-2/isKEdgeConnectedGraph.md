# isKEdgeConnectedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cuts-connectivity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cuts-connectivity.ts)

**Surfaces:** functions export

**Usage**

```ts
isKEdgeConnectedGraph(input: GraphInput, k: number): boolean
```

**See Also:** [`findEdgeCut`](../f-1/findEdgeCut.md) · [`findEdgeIndependentPaths`](../f-1/findEdgeIndependentPaths.md) · [`findVertexCut`](../f-1/findVertexCut.md) · [`findVertexIndependentPaths`](../f-1/findVertexIndependentPaths.md) · [`isKVertexConnectedGraph`](isKVertexConnectedGraph.md) · [`kCoreComponents`](../j-l/kCoreComponents.md) · [`kEdgeConnectedComponents`](../j-l/kEdgeConnectedComponents.md) · [`kVertexConnectedComponents`](../j-l/kVertexConnectedComponents.md)
<!-- END GENERATED -->

Test whether a graph survives the removal of any `k - 1` edges.

## Details

- Reports `true` when the edge connectivity is at least `k`.
- A graph with fewer than two vertices has connectivity `0`, so it reports `false` for every `k`.
- `k` must be a positive integer.
- Every cycle is 2-edge-connected and every tree is not.

## Examples

### Basic Examples

```ts
isKEdgeConnectedGraph(cycleGraph(4), 2); // => true
isKEdgeConnectedGraph(pathGraph(4), 2); // => false
```

## See Also

[`edgeConnectivity`](../e/edgeConnectivity.md), [`isKVertexConnectedGraph`](isKVertexConnectedGraph.md), [`kEdgeConnectedComponents`](../j-l/kEdgeConnectedComponents.md).
