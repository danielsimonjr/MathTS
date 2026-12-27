# graphAssortativity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
graphAssortativity(input: GraphInput): number
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](globalClusteringCoefficient.md) · [`graphDiameter`](graphDiameter.md)
<!-- END GENERATED -->

Degree assortativity coefficient: the Pearson correlation of the degrees at the two ends of an edge.

## Details

- For an undirected graph both half-edges of each edge enter the correlation, so the value lies in `[-1, 1]`.
- For a directed graph the call correlates the out-degree of the source with the in-degree of the target along each edge.
- A graph with no edge, or with zero degree variance such as a regular graph, reports `NaN`.
- A star is perfectly disassortative and reports `-1`.

## Examples

### Basic Examples

```ts
graphAssortativity(pathGraph(5)); // => -0.3333333333333333
graphAssortativity(starGraph(5)); // => -1
```

### Possible Issues

A regular graph has no degree variance, so the coefficient is undefined:

```ts
Number.isNaN(graphAssortativity(cycleGraph(6))); // => true
```

## See Also

[`graphDensity`](graphDensity.md), [`meanDegreeConnectivity`](../m-o/meanDegreeConnectivity.md), [`vertexDegree`](../v-1/vertexDegree.md).
