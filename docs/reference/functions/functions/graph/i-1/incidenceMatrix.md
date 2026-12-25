# incidenceMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
incidenceMatrix(input: GraphInput, options: IncidenceMatrixOptions = {}): number[][]
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md)
<!-- END GENERATED -->

Vertex-edge incidence matrix with the Mathematica sign convention.

## Details

- An undirected edge carries `+1` at both endpoints and a self-loop carries `2`.
- A directed edge carries `-1` at its tail and `+1` at its head, and a self-loop carries `0`.
- `options.oriented` overrides the default, which follows the directedness of the graph.

## Examples

### Basic Examples

```ts
incidenceMatrix(cycleGraph(3)); // => [[1,0,1],[1,1,0],[0,1,1]]
incidenceMatrix(digraph([0, 1], [1, 2])); // => [[-1,0],[1,-1],[0,1]]
```

## See Also

[`incidence`](incidence.md), [`incidenceList`](incidenceList.md), [`adjacencyGraph`](../a-b/adjacencyGraph.md).
