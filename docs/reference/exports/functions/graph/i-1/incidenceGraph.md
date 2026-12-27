# incidenceGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
incidenceGraph(matrix: NativeMatrixInput<number[][]>): Graph
```

**See Also:** [`expressionGraph`](../e/expressionGraph.md) · [`gridGraph`](../g-2/gridGraph.md) · [`hararyGraph`](../h/hararyGraph.md) · [`hypercubeGraph`](../h/hypercubeGraph.md) · [`kirchhoffGraph`](../j-l/kirchhoffGraph.md) · [`knightTourGraph`](../j-l/knightTourGraph.md) · [`pathGraph`](../p-r/pathGraph.md) · [`petersenGraph`](../p-r/petersenGraph.md)
<!-- END GENERATED -->

Graph with a given vertex-edge incidence matrix.

## Details

- Rows are vertices and columns are edges; the edges keep the column order.
- A column with two entries `1` is an undirected edge, a column with one entry `2` is a loop, and a column with `-1` and `1` is a directed edge from the `-1` row to the `1` row.
- A matrix with any negative entry gives a directed graph, which is the convention of [`incidenceMatrix`](incidenceMatrix.md).
- A column that describes no edge throws `RangeError`.

## Examples

### Basic Examples

```ts
const g = incidenceGraph([
  [1, 1],
  [1, 0],
  [0, 1],
]);
numNodes(g); // => 3
numEdges(g); // => 2
isDirectedGraph(g); // => false
```

## See Also

[`incidenceMatrix`](incidenceMatrix.md), [`incidence`](incidence.md), [`kirchhoffGraph`](../j-l/kirchhoffGraph.md).
