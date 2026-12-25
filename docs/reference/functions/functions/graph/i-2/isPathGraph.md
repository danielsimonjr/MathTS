# isPathGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/graph-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/graph-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
isPathGraph(input: GraphInput): boolean
```

**See Also:** [`isMixedGraph`](isMixedGraph.md) · [`isSimpleGraph`](isSimpleGraph.md) · [`isTreeGraph`](isTreeGraph.md) · [`isUndirectedGraph`](isUndirectedGraph.md) · [`reverseGraph`](../p-r/reverseGraph.md) · [`simpleGraph`](../s/simpleGraph.md) · [`transitiveClosureGraph`](../t-u/transitiveClosureGraph.md) · [`transitiveReductionGraph`](../t-u/transitiveReductionGraph.md)
<!-- END GENERATED -->

Test whether a graph is a path.

## Details

- A path is a tree with no vertex of degree three or more, so it holds `n - 1` edges.
- In a directed graph every edge must point the same way.
- One vertex is a path, and the graph without vertices is not.
- A star with four or more vertices is not a path.

## Examples

### Basic Examples

```ts
isPathGraph(pathGraph(4)); // => true
isPathGraph(starGraph(4)); // => false
```

## See Also

[`pathGraph`](../p-r/pathGraph.md), [`isTreeGraph`](isTreeGraph.md), [`isSimpleGraph`](isSimpleGraph.md).
