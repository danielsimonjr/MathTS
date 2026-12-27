# incidence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
incidence(input: GraphInput, options: IncidenceMatrixOptions = {}): number[][]
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md)
<!-- END GENERATED -->

Node-edge incidence matrix with the MATLAB sign convention.

## Details

- Returns an `n` by `m` matrix holding `-1` at the source of an edge and `+1` at its target, in edge order.
- A self-loop contributes `0`, so `B * B^T` equals the combinatorial Laplacian of a simple undirected graph.
- `options.oriented` overrides the orientation; it defaults to `true`.
- [`incidenceMatrix`](incidenceMatrix.md) is the Mathematica convention, which leaves an undirected edge unoriented.

## Examples

### Basic Examples

```ts
incidence(cycleGraph(3)); // => [[-1,0,-1],[1,-1,0],[0,1,1]]
```

## See Also

[`incidenceMatrix`](incidenceMatrix.md), [`incidenceList`](incidenceList.md), [`adjacencyGraph`](../a-b/adjacencyGraph.md).
