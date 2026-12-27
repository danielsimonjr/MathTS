# edgeBetweennessCentrality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeBetweennessCentrality(input: GraphInput, options: EdgeBetweennessOptions = {}): number[]
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](eccentricityCentrality.md) · [`edgeConnectivity`](edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md) · [`graphDiameter`](../g-1/graphDiameter.md)
<!-- END GENERATED -->

Edge betweenness centrality of every edge, by Brandes' algorithm.

## Details

- Returns one value per edge, aligned with the edge order of the graph.
- In an undirected graph each unordered vertex pair is counted once, so the raw sum is halved.
- `options.weighted` uses the edge weights as lengths; `options.normalized` scales the values.
- A graph with no edge returns an empty array.

## Examples

### Basic Examples

```ts
edgeBetweennessCentrality(pathGraph(4)); // => [3,4,3]
```

## See Also

[`edgeConnectivity`](edgeConnectivity.md), [`degreeCentrality`](../d/degreeCentrality.md), [`edgeList`](../e/edgeList.md).
