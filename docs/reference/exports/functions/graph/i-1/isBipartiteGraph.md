# isBipartiteGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
isBipartiteGraph(input: GraphInput): boolean
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md)
<!-- END GENERATED -->

Test whether a graph is bipartite, that is, two-colorable.

## Details

- The test runs on the underlying undirected graph, so a directed graph is tested as if its edges were undirected.
- An empty or edgeless graph is bipartite; any graph with a self-loop or an odd cycle is not.
- An even cycle is bipartite and an odd cycle is not.

## Examples

### Basic Examples

```ts
isBipartiteGraph(cycleGraph(4)); // => true
isBipartiteGraph(cycleGraph(3)); // => false
```

## See Also

[`cycleGraph`](../c/cycleGraph.md), [`isCompleteGraph`](isCompleteGraph.md), [`graphColoring`](../g-1/graphColoring.md).
