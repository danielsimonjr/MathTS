# gridGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
gridGraph(dims: readonly number[], options: FamilyGraphOptions = {}): Graph
```

**See Also:** [`expressionGraph`](../e/expressionGraph.md) · [`hararyGraph`](../h/hararyGraph.md) · [`hypercubeGraph`](../h/hypercubeGraph.md) · [`incidenceGraph`](../i-1/incidenceGraph.md) · [`kirchhoffGraph`](../j-l/kirchhoffGraph.md) · [`knightTourGraph`](../j-l/knightTourGraph.md) · [`pathGraph`](../p-r/pathGraph.md) · [`petersenGraph`](../p-r/petersenGraph.md)
<!-- END GENERATED -->

Grid graph on the points of a rectangular lattice.

## Details

- `dims` holds the number of points along each axis; neighbours along one axis are joined and diagonals are not.
- The vertices are in row-major order, so the last axis varies fastest, and each vertex carries its lattice point in `attributes.position`.
- `options.directed: true` orients every edge towards the larger coordinate.
- A two-by-three grid holds six vertices and seven edges.

## Examples

### Basic Examples

```ts
numNodes(gridGraph([2, 3])); // => 6
numEdges(gridGraph([2, 3])); // => 7
```

## See Also

[`torusGraph`](../t-u/torusGraph.md), [`hypercubeGraph`](../h/hypercubeGraph.md).
