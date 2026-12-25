# transClosure

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
transClosure(input: Graph, options?: TransClosureOptions): Digraph
transClosure(input: GraphInput, options?: TransClosureOptions): Digraph | number[][]
transClosure(input: GraphInput, options: TransClosureOptions = {}): Digraph | number[][]
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md)
<!-- END GENERATED -->

Transitive closure of a directed graph (MATLAB `transclosure`).

## Details

- Adds an edge `u` → `v` whenever `v` is reachable from `u` by a path of one or more edges.
- A graph input returns a directed graph; a matrix input returns a `0`/`1` adjacency matrix.
- A chain of three vertices becomes the complete acyclic graph on three vertices, with six edges.
- [`transitiveClosureGraph`](transitiveClosureGraph.md) is the Mathematica-named counterpart.

## Examples

### Basic Examples

```ts
const t = transClosure(digraph([0, 1, 2], [1, 2, 3]));
numEdges(t); // => 6
```

## See Also

[`transitiveClosureGraph`](transitiveClosureGraph.md), [`transReduction`](transReduction.md), [`digraph`](../d/digraph.md).
