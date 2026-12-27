# numNodes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
numNodes(input: GraphInput): number
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return the number of vertices in a graph or a square adjacency matrix (MATLAB `numnodes`).

## Details

- For a graph object the count is the length of the vertex array.
- For a matrix the count is its dimension; a non-square matrix throws.
- [`vertexList`](../v-1/vertexList.md) returns the vertex indices themselves.

## Examples

### Basic Examples

```ts
numNodes(graph(4)); // => 4
numNodes(graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3])); // => 4
```

## See Also

[`numEdges`](numEdges.md), [`vertexList`](../v-1/vertexList.md), [`vertexCount`](../v-1/vertexCount.md).
