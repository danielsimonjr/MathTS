# torusGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
torusGraph(dims: readonly number[], options: FamilyGraphOptions = {}): Graph
```

**See Also:** [`expressionGraph`](../e/expressionGraph.md) · [`gridGraph`](../g-2/gridGraph.md) · [`hararyGraph`](../h/hararyGraph.md) · [`hypercubeGraph`](../h/hypercubeGraph.md) · [`incidenceGraph`](../i-1/incidenceGraph.md) · [`kirchhoffGraph`](../j-l/kirchhoffGraph.md) · [`knightTourGraph`](../j-l/knightTourGraph.md) · [`pathGraph`](../p-r/pathGraph.md)
<!-- END GENERATED -->

Torus graph: a grid graph whose axes close into cycles.

## Details

- Joins the points of a rectangular lattice as [`gridGraph`](../g-2/gridGraph.md) does, and adds the wrap-around edge along each axis.
- An axis with one or two points does not wrap, so the graph stays simple.
- A three-by-three torus holds nine vertices and eighteen edges, four per vertex.
- `options.directed` orients every edge in the direction of growing coordinates.

## Examples

### Basic Examples

```ts
numNodes(torusGraph([3, 3])); // => 9
numEdges(torusGraph([3, 3])); // => 18
```

## See Also

[`gridGraph`](../g-2/gridGraph.md), [`circulantGraph`](../c/circulantGraph.md), [`hypercubeGraph`](../h/hypercubeGraph.md).
