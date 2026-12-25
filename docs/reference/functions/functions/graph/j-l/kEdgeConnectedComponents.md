# kEdgeConnectedComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cuts-connectivity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cuts-connectivity.ts)

**Surfaces:** functions export

**Usage**

```ts
kEdgeConnectedComponents(input: GraphInput, k: number): number[][]
```

**See Also:** [`findEdgeCut`](../f-1/findEdgeCut.md) · [`findEdgeIndependentPaths`](../f-1/findEdgeIndependentPaths.md) · [`findVertexCut`](../f-1/findVertexCut.md) · [`findVertexIndependentPaths`](../f-1/findVertexIndependentPaths.md) · [`isKEdgeConnectedGraph`](../i-2/isKEdgeConnectedGraph.md) · [`isKVertexConnectedGraph`](../i-2/isKVertexConnectedGraph.md) · [`kCoreComponents`](kCoreComponents.md) · [`kVertexConnectedComponents`](kVertexConnectedComponents.md)
<!-- END GENERATED -->

The `k`-edge-connected components of a graph.

## Details

- Two vertices share a component when at least `k` edge-disjoint paths join them, in both directions for a directed graph.
- Parallel edges count separately, so a pair joined twice is 2-edge-connected.
- Returns a partition of the vertices, largest component first.
- `k` must be a positive integer.

## Examples

### Basic Examples

```ts
kEdgeConnectedComponents(cycleGraph(4), 2); // => [[0,1,2,3]]
```

## See Also

[`kVertexConnectedComponents`](kVertexConnectedComponents.md), [`kCoreComponents`](kCoreComponents.md), [`isKEdgeConnectedGraph`](../i-2/isKEdgeConnectedGraph.md).
