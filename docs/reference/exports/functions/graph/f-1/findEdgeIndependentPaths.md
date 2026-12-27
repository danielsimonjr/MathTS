# findEdgeIndependentPaths

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cuts-connectivity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cuts-connectivity.ts)

**Surfaces:** functions export

**Usage**

```ts
findEdgeIndependentPaths(input: GraphInput, s: GraphNodeRef, t: GraphNodeRef, k = Infinity): number[][]
```

**See Also:** [`findEdgeCut`](findEdgeCut.md) · [`findVertexCut`](findVertexCut.md) · [`findVertexIndependentPaths`](findVertexIndependentPaths.md) · [`isKEdgeConnectedGraph`](../i-2/isKEdgeConnectedGraph.md) · [`isKVertexConnectedGraph`](../i-2/isKVertexConnectedGraph.md) · [`kCoreComponents`](../j-l/kCoreComponents.md) · [`kEdgeConnectedComponents`](../j-l/kEdgeConnectedComponents.md) · [`kVertexConnectedComponents`](../j-l/kVertexConnectedComponents.md)
<!-- END GENERATED -->

Paths from one vertex to another that share no edge.

## Details

- Returns the paths as vertex lists, shortest first, and `[]` when the target is unreachable.
- `k` caps the number of paths; its default `Infinity` gives a maximum set, whose size equals the local edge connectivity.
- Two edge-disjoint paths between the same endpoints can share a vertex.
- [`findVertexIndependentPaths`](findVertexIndependentPaths.md) forbids a shared inner vertex instead.

## Examples

### Basic Examples

```ts
findEdgeIndependentPaths(cycleGraph(4), 0, 2); // => [[0,1,2],[0,3,2]]
findEdgeIndependentPaths(cycleGraph(4), 0, 2).length; // => 2
```

## See Also

[`findVertexIndependentPaths`](findVertexIndependentPaths.md), [`edgeConnectivity`](../e/edgeConnectivity.md), [`findPath`](findPath.md).
