# hasCycles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
hasCycles(input: GraphInput, options: HasCyclesOptions = {}): boolean
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md)
<!-- END GENERATED -->

Test whether a graph holds at least one cycle (MATLAB `hascycles`).

## Details

- A directed graph is tested for a directed cycle, a self-loop included.
- An undirected graph is tested for a self-loop, a parallel edge, or a simple cycle of length three or more.
- `options.directed` overrides the reading of a matrix input.

## Examples

### Basic Examples

```ts
hasCycles(cycleGraph(4)); // => true
hasCycles(pathGraph(4)); // => false
```

## See Also

[`isDAG`](../i-1/isDAG.md), [`isTreeGraph`](../i-2/isTreeGraph.md), [`allCycles`](../a-b/allCycles.md).
