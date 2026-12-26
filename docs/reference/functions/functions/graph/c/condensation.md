# condensation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
condensation(input: GraphInput): Digraph
```

**See Also:** [`connectedGraphComponents`](connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md) · [`graphDiameter`](../g-1/graphDiameter.md)
<!-- END GENERATED -->

Contract each strongly connected component of a directed graph into one vertex (MATLAB `condensation`).

## Details

- The result is always a directed acyclic graph, so [`isDAG`](../i-1/isDAG.md) returns `true`.
- Vertex `c` of the result carries `attributes.members` (the original vertices) and `attributes.size`.
- The graph annotations hold `components` (one member array per component) and `componentOf` (the component of each original vertex).
- An undirected graph throws `TypeError`; a square matrix is read as directed.

## Examples

### Basic Examples

```ts
const d = digraph([0, 1, 2, 2], [1, 2, 0, 3]);
const c = condensation(d);
numNodes(c); // => 2
numEdges(c); // => 1
isDAG(c); // => true
```

### Properties and Relations

```ts
const c = condensation(digraph([0, 1, 2, 2], [1, 2, 0, 3]));
c.annotations.components; // => [[0,1,2],[3]]
```

## See Also

[`csgraphConnectedComponents`](csgraphConnectedComponents.md), [`transReduction`](../t-u/transReduction.md), [`digraph`](../d/digraph.md).
