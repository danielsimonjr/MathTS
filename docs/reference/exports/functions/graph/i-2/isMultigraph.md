# isMultigraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
isMultigraph(input: GraphInput): boolean
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Test whether a graph holds parallel edges (MATLAB `ismultigraph`).

## Details

- An undirected graph with two or more edges between one pair of vertices is a multigraph.
- A dense adjacency matrix cannot express parallel edges, so the matrix form always returns `false` after the input is validated.
- [`simplifyGraph`](../s/simplifyGraph.md) removes the parallel edges.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
isMultigraph(g); // => true
isMultigraph(cycleGraph(4)); // => false
```

## See Also

[`simplifyGraph`](../s/simplifyGraph.md), [`isSimpleGraph`](isSimpleGraph.md), [`edgeCount`](../e/edgeCount.md).
