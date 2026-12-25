# kCoreComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cuts-connectivity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cuts-connectivity.ts)

**Surfaces:** functions export

**Usage**

```ts
kCoreComponents(input: GraphInput, k: number, options: KCoreOptions = {}): number[][]
```

**See Also:** [`findEdgeCut`](../f-1/findEdgeCut.md) · [`findEdgeIndependentPaths`](../f-1/findEdgeIndependentPaths.md) · [`findVertexCut`](../f-1/findVertexCut.md) · [`findVertexIndependentPaths`](../f-1/findVertexIndependentPaths.md) · [`isKEdgeConnectedGraph`](../i-2/isKEdgeConnectedGraph.md) · [`isKVertexConnectedGraph`](../i-2/isKVertexConnectedGraph.md) · [`kEdgeConnectedComponents`](kEdgeConnectedComponents.md) · [`kVertexConnectedComponents`](kVertexConnectedComponents.md)
<!-- END GENERATED -->

Connected components of the `k`-core.

## Details

- The `k`-core is the largest subgraph in which every vertex has degree at least `k`; loops and parallel edges do not count.
- Returns vertex lists, largest component first, and `[]` when the `k`-core is empty.
- `k` must be a non-negative integer; `k = 0` keeps every vertex.
- A star has no `2`-core, and a cycle is its own `2`-core.

## Examples

### Basic Examples

```ts
kCoreComponents(starGraph(5), 2); // => []
kCoreComponents(cycleGraph(4), 2); // => [[0,1,2,3]]
```

## See Also

[`kEdgeConnectedComponents`](kEdgeConnectedComponents.md), [`kVertexConnectedComponents`](kVertexConnectedComponents.md), [`vertexDegree`](../v-1/vertexDegree.md).
