# isCompleteGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
isCompleteGraph(input: GraphInput): boolean
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md)
<!-- END GENERATED -->

Test whether a graph is a simple complete graph.

## Details

- Every distinct pair of vertices must be adjacent, and no self-loop may be present.
- A graph with at most one vertex reports `true` unless it holds a self-loop.
- A directed graph is tested for an edge in every ordered pair.

## Examples

### Basic Examples

```ts
isCompleteGraph(completeGraph(4)); // => true
isCompleteGraph(pathGraph(4)); // => false
```

## See Also

[`completeGraph`](../c/completeGraph.md), [`isBipartiteGraph`](isBipartiteGraph.md), [`isSimpleGraph`](../i-2/isSimpleGraph.md).
