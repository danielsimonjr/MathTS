# findNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
findNode(input: GraphInput, ref: GraphNodeRef): number
findNode(input: GraphInput, refs: readonly GraphNodeRef[]): number[]
findNode(input: GraphInput, refOrRefs: GraphNodeRef | readonly GraphNodeRef[]): number | number[]
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Look up a vertex index by name, or confirm a numeric index.

## Details

- A numeric reference is returned unchanged when it is in range.
- A name is resolved against the vertex names; a name the graph does not hold returns `-1`.
- An array of references returns an array of indices, each `-1` when absent.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
findNode(g, 2); // => 2
findNode(g, 9); // => -1
```

### Scope

```ts
const g = graph({ edges: [{ from: 'a', to: 'b' }], nodeNames: ['a', 'b'] });
findNode(g, 'b'); // => 1
```

## See Also

[`findEdge`](findEdge.md), [`vertexList`](../v-1/vertexList.md), [`vertexIndex`](../v-1/vertexIndex.md).
