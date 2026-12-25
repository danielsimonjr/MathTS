# isMixedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/graph-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/graph-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
isMixedGraph(value: unknown): boolean
```

**See Also:** [`isPathGraph`](isPathGraph.md) · [`isSimpleGraph`](isSimpleGraph.md) · [`isTreeGraph`](isTreeGraph.md) · [`isUndirectedGraph`](isUndirectedGraph.md) · [`reverseGraph`](../p-r/reverseGraph.md) · [`simpleGraph`](../s/simpleGraph.md) · [`transitiveClosureGraph`](../t-u/transitiveClosureGraph.md) · [`transitiveReductionGraph`](../t-u/transitiveReductionGraph.md)
<!-- END GENERATED -->

Test for a list of edges that holds both directed and undirected edges.

## Details

- A graph object is directed or undirected as a whole, so a graph object always reports `false`.
- A list of edges from [`directedEdge`](../d/directedEdge.md) and [`undirectedEdge`](../t-u/undirectedEdge.md) can be mixed, and is mixed when both kinds appear.
- A value that is not an array, or an item without `from` and `to`, reports `false`.

## Examples

### Basic Examples

```ts
isMixedGraph([directedEdge(0, 1), undirectedEdge(1, 2)]); // => true
isMixedGraph([directedEdge(0, 1)]); // => false
```

## See Also

[`directedEdge`](../d/directedEdge.md), [`undirectedEdge`](../t-u/undirectedEdge.md), [`isDirectedGraph`](../i-1/isDirectedGraph.md).
