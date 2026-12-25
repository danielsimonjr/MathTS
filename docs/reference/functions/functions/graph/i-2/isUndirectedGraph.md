# isUndirectedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/graph-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/graph-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
isUndirectedGraph(value: unknown): boolean
```

**See Also:** [`isMixedGraph`](isMixedGraph.md) · [`isPathGraph`](isPathGraph.md) · [`isSimpleGraph`](isSimpleGraph.md) · [`isTreeGraph`](isTreeGraph.md) · [`reverseGraph`](../p-r/reverseGraph.md) · [`simpleGraph`](../s/simpleGraph.md) · [`transitiveClosureGraph`](../t-u/transitiveClosureGraph.md) · [`transitiveReductionGraph`](../t-u/transitiveReductionGraph.md)
<!-- END GENERATED -->

Test whether a value is an undirected graph object.

## Details

- Reports `true` only for a graph object whose directed flag is `false`.
- A value that is not a graph, such as a matrix or an edge list, reports `false`.
- [`isDirectedGraph`](../i-1/isDirectedGraph.md) is the opposite test.

## Examples

### Basic Examples

```ts
isUndirectedGraph(graph(2)); // => true
isUndirectedGraph(digraph([0], [1])); // => false
```

## See Also

[`isDirectedGraph`](../i-1/isDirectedGraph.md), [`undirectedGraph`](../t-u/undirectedGraph.md), [`isGraph`](../i-1/isGraph.md).
