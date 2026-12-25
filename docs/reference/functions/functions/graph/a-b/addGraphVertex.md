# addGraphVertex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
addGraphVertex(input: GraphInput, spec: number | string | readonly (string | { readonly name?: string; readonly attributes?: Readonly<Record<string, unknown>>; })[], attributes?: Readonly<Record<string, unknown>>): Graph
```

**See Also:** [`addEdge`](addEdge.md) · [`addGraphNode`](addGraphNode.md) · [`adjacencyGraph`](adjacencyGraph.md) · [`adjacencyList`](adjacencyList.md) · [`annotationValue`](annotationValue.md) · [`booleanGraph`](booleanGraph.md) · [`directedGraph`](../d/directedGraph.md) · [`edgeAdd`](../e/edgeAdd.md)
<!-- END GENERATED -->

Alias of [`addGraphNode`](addGraphNode.md) that returns a new graph with vertices added.

## Details

- Accepts the same arguments as `addGraphNode`: a count, a name, or an array of names and `{ name?, attributes? }` descriptors, plus an optional attribute record.
- The result keeps the directedness of the input graph and leaves the input unchanged.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
numNodes(addGraphVertex(g, 2)); // => 6
```

## See Also

[`addGraphNode`](addGraphNode.md), [`rmNode`](../p-r/rmNode.md).
