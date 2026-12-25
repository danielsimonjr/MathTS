# connectedGraphComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
connectedGraphComponents(input: GraphInput): Graph[]
```

**See Also:** [`condensation`](condensation.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md) · [`graphDiameter`](../g-1/graphDiameter.md)
<!-- END GENERATED -->

Split a graph into its connected-component subgraphs.

## Details

- An undirected graph splits into connected components; a directed graph splits into strongly connected components, matching Mathematica.
- The components are ordered by descending vertex count, then by ascending smallest vertex index.
- Each component is an induced subgraph, so an edge to another component is absent.
- The empty graph returns an empty array.

## Examples

### Basic Examples

```ts
const g = graph({ edges: [{ from: 0, to: 1 }], numNodes: 5 });
connectedGraphComponents(g).length; // => 4
connectedGraphComponents(g).map((c) => numNodes(c)); // => [2,1,1,1]
```

## See Also

[`csgraphConnectedComponents`](csgraphConnectedComponents.md), [`condensation`](condensation.md), [`isBipartiteGraph`](../i-1/isBipartiteGraph.md).
