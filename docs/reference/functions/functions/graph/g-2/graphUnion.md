# graphUnion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
graphUnion(first: GraphInput, second: GraphInput, ...rest: GraphInput[]): Graph
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Compute the union of two or more graphs (Mathematica `GraphUnion`).

## Details

- Vertices with the same name are unified; unnamed graphs are aligned by 0-based index up to the largest vertex count.
- A duplicate simple edge is kept once, with the weight of its first copy.
- The result is directed when any input is directed.

## Examples

### Basic Examples

```ts
const g1 = graph([0, 1], [1, 0]);
const g2 = graph([1, 2], [2, 1]);
const u = graphUnion(g1, g2);
numNodes(u); // => 3
numEdges(u); // => 2
```

## See Also

[`graphSum`](../g-1/graphSum.md), [`graphIntersection`](../g-1/graphIntersection.md), [`graphDisjointUnion`](../g-1/graphDisjointUnion.md), [`booleanGraph`](../a-b/booleanGraph.md).
