# simplifyGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
simplifyGraph(input: GraphInput, options?: SimplifyGraphOptions): Graph
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return a simple graph: parallel edges collapsed and self-loops dropped (MATLAB `simplify`).

## Details

- `options.parallelEdges` selects the kept copy, `'first'` by default; `options.omitSelfLoops` defaults to `true`.
- With `omitSelfLoops: false` the self-loops stay and only the parallel edges are collapsed.
- The name `simplifyGraph` avoids a collision with the CAS function `simplify`; the graph object also exposes `simplify`.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
numEdges(g); // => 5
numEdges(simplifyGraph(g)); // => 3
```

## See Also

[`isMultigraph`](../i-2/isMultigraph.md), [`simpleGraph`](simpleGraph.md), [`isSimpleGraph`](../i-2/isSimpleGraph.md).
