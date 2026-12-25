# findVertexIndependentPaths

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cuts-connectivity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cuts-connectivity.ts)

**Surfaces:** functions export

**Usage**

```ts
findVertexIndependentPaths(input: GraphInput, s: GraphNodeRef, t: GraphNodeRef, k = Infinity): number[][]
```

**See Also:** [`findEdgeCut`](findEdgeCut.md) · [`findEdgeIndependentPaths`](findEdgeIndependentPaths.md) · [`findVertexCut`](findVertexCut.md) · [`isKEdgeConnectedGraph`](../i-2/isKEdgeConnectedGraph.md) · [`isKVertexConnectedGraph`](../i-2/isKVertexConnectedGraph.md) · [`kCoreComponents`](../j-l/kCoreComponents.md) · [`kEdgeConnectedComponents`](../j-l/kEdgeConnectedComponents.md) · [`kVertexConnectedComponents`](../j-l/kVertexConnectedComponents.md)
<!-- END GENERATED -->

Paths from one vertex to another that share no inner vertex.

## Details

- Returns the paths as vertex lists, shortest first, and `[]` when the target is unreachable.
- `k` caps the number of paths; its default `Infinity` gives a maximum set, whose size equals the local vertex connectivity.
- Parallel edges give one path, because a second copy shares both endpoints.
- [`findEdgeIndependentPaths`](findEdgeIndependentPaths.md) forbids a shared edge instead.

## Examples

### Basic Examples

```ts
findVertexIndependentPaths(cycleGraph(4), 0, 2).length; // => 2
```

## See Also

[`findEdgeIndependentPaths`](findEdgeIndependentPaths.md), [`vertexConnectivity`](../v-1/vertexConnectivity.md), [`findVertexCut`](findVertexCut.md).
