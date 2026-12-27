# expressionGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
expressionGraph(expression: string | MathNode, options: FamilyGraphOptions = {}): Graph
```

**See Also:** [`gridGraph`](../g-2/gridGraph.md) · [`hararyGraph`](../h/hararyGraph.md) · [`hypercubeGraph`](../h/hypercubeGraph.md) · [`incidenceGraph`](../i-1/incidenceGraph.md) · [`kirchhoffGraph`](../j-l/kirchhoffGraph.md) · [`knightTourGraph`](../j-l/knightTourGraph.md) · [`pathGraph`](../p-r/pathGraph.md) · [`petersenGraph`](../p-r/petersenGraph.md)
<!-- END GENERATED -->

Tree of a mathematical expression, one vertex per operator, symbol and constant.

## Details

- Vertex 0 is the root, and the vertices follow depth-first reading order; a parenthesis has no vertex.
- Each vertex carries `attributes.label`, the operator, the name or the value it renders.
- `options.directed: true` orients each edge from an operation to its arguments.
- The input is expression text or a parsed expression node; anything else throws `TypeError`.

## Examples

### Basic Examples

```ts
const g = expressionGraph('x^2 + 1');
numNodes(g); // => 5
vertexLabels(g); // => ["+","^","x","2","1"]
```

## See Also

[`vertexLabels`](../v-1/vertexLabels.md), [`treeGraph`](../t-u/treeGraph.md), [`graph`](../g-1/graph.md).
