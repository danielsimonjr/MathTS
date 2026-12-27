# isDAG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
isDAG(input: GraphInput): boolean
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md)
<!-- END GENERATED -->

Test whether a directed graph is acyclic (MATLAB `isdag`).

## Details

- Reports `false` for any directed cycle, a self-loop included.
- An undirected graph object throws `TypeError`, because the question only applies to a directed graph.
- A square matrix is read as directed.

## Examples

### Basic Examples

```ts
isDAG(digraph([0, 1, 2], [1, 2, 3])); // => true
isDAG(digraph([0, 1, 2], [1, 2, 0])); // => false
```

## See Also

[`hasCycles`](../h/hasCycles.md), [`transReduction`](../t-u/transReduction.md), [`digraph`](../d/digraph.md).
