# kirchhoffGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
kirchhoffGraph(matrix: NativeMatrixInput<number[][]>): Graph
```

**See Also:** [`expressionGraph`](../e/expressionGraph.md) · [`gridGraph`](../g-2/gridGraph.md) · [`hararyGraph`](../h/hararyGraph.md) · [`hypercubeGraph`](../h/hypercubeGraph.md) · [`incidenceGraph`](../i-1/incidenceGraph.md) · [`knightTourGraph`](knightTourGraph.md) · [`pathGraph`](../p-r/pathGraph.md) · [`petersenGraph`](../p-r/petersenGraph.md)
<!-- END GENERATED -->

Graph with a given Kirchhoff (Laplacian) matrix.

## Details

- The matrix is `D - A`: the adjacency matrix subtracted from the diagonal matrix of its row sums, so every row sums to zero.
- An off-diagonal entry `-k` adds `k` parallel edges between the two vertices.
- A symmetric matrix gives an undirected graph and any other matrix a directed one.
- A matrix that is not square, or is not a Kirchhoff matrix, throws `RangeError`.

## Examples

### Basic Examples

```ts
const g = kirchhoffGraph([
  [1, -1, 0],
  [-1, 2, -1],
  [0, -1, 1],
]);
numNodes(g); // => 3
numEdges(g); // => 2
```

## See Also

[`incidenceGraph`](../i-1/incidenceGraph.md), [`incidence`](../i-1/incidence.md), [`graph`](../g-1/graph.md).
