# edgeConnectivity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeConnectivity(input: GraphInput, s?: GraphNodeRef, t?: GraphNodeRef): number
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](eccentricityCentrality.md) · [`edgeBetweennessCentrality`](edgeBetweennessCentrality.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md) · [`graphDiameter`](../g-1/graphDiameter.md)
<!-- END GENERATED -->

Global edge connectivity, or the local edge connectivity between two vertices.

## Details

- `edgeConnectivity(g)` is the smallest number of edges whose removal disconnects the graph.
- `edgeConnectivity(g, s, t)` is the smallest number of edges whose removal disconnects `s` from `t`; passing only one endpoint throws `TypeError`.
- Edge multiplicities count, so a parallel edge raises the value.
- An empty, single-vertex or disconnected graph reports `0`, and `s === t` reports `0`.

## Examples

### Basic Examples

```ts
edgeConnectivity(cycleGraph(4)); // => 2
edgeConnectivity(pathGraph(4)); // => 1
```

## See Also

[`vertexConnectivity`](../v-1/vertexConnectivity.md), [`isKEdgeConnectedGraph`](../i-2/isKEdgeConnectedGraph.md), [`edgeBetweennessCentrality`](edgeBetweennessCentrality.md).
