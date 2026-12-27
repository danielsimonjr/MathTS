# kVertexConnectedComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cuts-connectivity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cuts-connectivity.ts)

**Surfaces:** functions export

**Usage**

```ts
kVertexConnectedComponents(input: GraphInput, k: number): number[][]
```

**See Also:** [`findEdgeCut`](../f-1/findEdgeCut.md) · [`findEdgeIndependentPaths`](../f-1/findEdgeIndependentPaths.md) · [`findVertexCut`](../f-1/findVertexCut.md) · [`findVertexIndependentPaths`](../f-1/findVertexIndependentPaths.md) · [`isKEdgeConnectedGraph`](../i-2/isKEdgeConnectedGraph.md) · [`isKVertexConnectedGraph`](../i-2/isKVertexConnectedGraph.md) · [`kCoreComponents`](kCoreComponents.md) · [`kEdgeConnectedComponents`](kEdgeConnectedComponents.md)
<!-- END GENERATED -->

The `k`-vertex-connected components of a graph.

## Details

- Returns the maximal vertex sets whose induced subgraph has vertex connectivity at least `k`, largest component first.
- Two components may share up to `k - 1` vertices, and a vertex may belong to none.
- `k = 1` gives the connected components with at least two vertices, and `k = 2` the biconnected components with at least three.
- `k` must be a positive integer.

## Examples

### Basic Examples

```ts
kVertexConnectedComponents(cycleGraph(4), 2); // => [[0,1,2,3]]
```

## See Also

[`biconnectedComponents`](../a-b/biconnectedComponents.md), [`kEdgeConnectedComponents`](kEdgeConnectedComponents.md), [`isKVertexConnectedGraph`](../i-2/isKVertexConnectedGraph.md).
