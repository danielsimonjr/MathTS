# knightTourGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
knightTourGraph(rows: number, columns: number): Graph
```

**See Also:** [`expressionGraph`](../e/expressionGraph.md) · [`gridGraph`](../g-2/gridGraph.md) · [`hararyGraph`](../h/hararyGraph.md) · [`hypercubeGraph`](../h/hypercubeGraph.md) · [`incidenceGraph`](../i-1/incidenceGraph.md) · [`kirchhoffGraph`](kirchhoffGraph.md) · [`pathGraph`](../p-r/pathGraph.md) · [`petersenGraph`](../p-r/petersenGraph.md)
<!-- END GENERATED -->

Knight's tour graph of a rectangular board.

## Details

- The vertices are the squares of a `rows` by `columns` board, in row-major order, and two squares are joined when a knight can move between them.
- Each vertex carries its square in `attributes.position` as `[row, column]`.
- Both arguments must be positive integers, and the allocation size is checked first.
- A three-by-three board holds nine squares and eight knight moves.

## Examples

### Basic Examples

```ts
numNodes(knightTourGraph(3, 3)); // => 9
numEdges(knightTourGraph(3, 3)); // => 8
```

## See Also

[`gridGraph`](../g-2/gridGraph.md), [`findHamiltonianCycle`](../f-1/findHamiltonianCycle.md), [`petersenGraph`](../p-r/petersenGraph.md).
