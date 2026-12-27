# transReduction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
transReduction(input: Graph): Digraph
transReduction(input: GraphInput): Digraph | number[][]
transReduction(input: GraphInput): Digraph | number[][]
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md)
<!-- END GENERATED -->

Transitive reduction of a directed graph (MATLAB `transreduction`).

## Details

- For an acyclic graph the result is the unique smallest subgraph with the same reachability relation.
- For a graph with cycles the call contracts the strongly connected components, reduces the condensation, and replaces each nontrivial component with a directed cycle.
- An undirected graph throws `TypeError`; a matrix input returns a matrix.
- [`transitiveReductionGraph`](transitiveReductionGraph.md) is the Mathematica-named counterpart.

## Examples

### Basic Examples

```ts
numEdges(transReduction(digraph([0, 1, 0], [1, 2, 2]))); // => 2
```

### Properties and Relations

A reduction followed by a closure restores the reachability of the original graph:

```ts
const t = transClosure(digraph([0, 1, 2], [1, 2, 3]));
numEdges(transReduction(t)); // => 3
```

## See Also

[`transitiveReductionGraph`](transitiveReductionGraph.md), [`condensation`](../c/condensation.md), [`isDAG`](../i-1/isDAG.md).
