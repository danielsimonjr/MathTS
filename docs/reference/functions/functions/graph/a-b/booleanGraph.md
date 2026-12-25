# booleanGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
booleanGraph(op: BooleanGraphOperator, g1Input: GraphInput, g2Input: GraphInput): Graph
```

**See Also:** [`addEdge`](addEdge.md) · [`addGraphNode`](addGraphNode.md) · [`addGraphVertex`](addGraphVertex.md) · [`adjacencyGraph`](adjacencyGraph.md) · [`adjacencyList`](adjacencyList.md) · [`annotationValue`](annotationValue.md) · [`directedGraph`](../d/directedGraph.md) · [`edgeAdd`](../e/edgeAdd.md)
<!-- END GENERATED -->

Combine two graphs by applying a Boolean operator to their edge sets.

## Details

- Reads `op(hasEdge(g1, u, v), hasEdge(g2, u, v))` over every pair of distinct vertices and over the self-loops present in either graph.
- `op` is a named operator — `'and'`, `'or'`, `'xor'`, `'difference'`, `'nand'`, `'nor'` — or a predicate `(a, b) => boolean`.
- The vertex count is the larger of the two; the result is directed when either input is directed.
- The operator name is resolved before the graphs are read, so an unknown name throws.

## Examples

### Basic Examples

```ts
const g1 = graph([0, 1], [1, 0]);
const g2 = graph([1, 2], [2, 1]);
numEdges(booleanGraph('or', g1, g2)); // => 2
numEdges(booleanGraph('and', g1, g2)); // => 0
```

### Scope

```ts
const g1 = graph([0, 1], [1, 0]);
const g2 = graph([1, 2], [2, 1]);
numEdges(booleanGraph('xor', g1, g2)); // => 2
```

## See Also

[`graphUnion`](../g-2/graphUnion.md), [`graphIntersection`](../g-1/graphIntersection.md), [`graphDifference`](../g-1/graphDifference.md).
