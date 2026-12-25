# addGraphNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
addGraphNode(input: GraphInput, spec: | number | string | readonly ( string | { readonly name?: string; readonly attributes?: Readonly<Record<string, unknown>> } )[], attributes?: Readonly<Record<string, unknown>>): Graph
```

**See Also:** [`addEdge`](addEdge.md) · [`addGraphVertex`](addGraphVertex.md) · [`adjacencyGraph`](adjacencyGraph.md) · [`adjacencyList`](adjacencyList.md) · [`annotationValue`](annotationValue.md) · [`booleanGraph`](booleanGraph.md) · [`directedGraph`](../d/directedGraph.md) · [`edgeAdd`](../e/edgeAdd.md)
<!-- END GENERATED -->

Return a new graph with one or more vertices added (MATLAB `addnode`).

## Details

- `spec` is a count, a vertex name, or an array of names and `{ name?, attributes? }` descriptors.
- A count appends that many unnamed vertices; a name appends one named vertex, and the name becomes addressable by [`findNode`](../f-1/findNode.md).
- `attributes` is attached to every added vertex when the specification carries none.
- The name `addGraphNode` is used at the top level to avoid a collision with the symbolic-regression mutation operator `addNode`; the graph object also exposes `addNode`.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
numNodes(g); // => 4
numNodes(addGraphNode(g, 'x')); // => 5
```

## See Also

[`addGraphVertex`](addGraphVertex.md), [`addEdge`](addEdge.md), [`rmNode`](../p-r/rmNode.md).
