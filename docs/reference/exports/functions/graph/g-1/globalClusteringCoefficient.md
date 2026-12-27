# globalClusteringCoefficient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
globalClusteringCoefficient(input: GraphInput): number
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`graphAssortativity`](graphAssortativity.md) · [`graphDiameter`](graphDiameter.md)
<!-- END GENERATED -->

Global clustering coefficient (transitivity) of a graph.

## Details

- Computes `3 * triangles / connectedTriples` on the underlying simple undirected graph, so parallel edges and self-loops do not count.
- The value lies in `[0, 1]`; the complete graph reports `1` and a tree reports `0`.
- A graph with no connected triple reports `0`.
- [`localClusteringCoefficient`](../j-l/localClusteringCoefficient.md) gives the per-vertex value.

## Examples

### Basic Examples

```ts
globalClusteringCoefficient(completeGraph(4)); // => 1
globalClusteringCoefficient(pathGraph(4)); // => 0
```

## See Also

[`localClusteringCoefficient`](../j-l/localClusteringCoefficient.md), [`meanClusteringCoefficient`](../m-o/meanClusteringCoefficient.md), [`graphDensity`](graphDensity.md).
