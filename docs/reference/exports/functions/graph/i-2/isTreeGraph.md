# isTreeGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/graph-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/graph-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
isTreeGraph(input: GraphInput): boolean
```

**See Also:** [`isMixedGraph`](isMixedGraph.md) · [`isPathGraph`](isPathGraph.md) · [`isSimpleGraph`](isSimpleGraph.md) · [`isUndirectedGraph`](isUndirectedGraph.md) · [`reverseGraph`](../p-r/reverseGraph.md) · [`simpleGraph`](../s/simpleGraph.md) · [`transitiveClosureGraph`](../t-u/transitiveClosureGraph.md) · [`transitiveReductionGraph`](../t-u/transitiveReductionGraph.md)
<!-- END GENERATED -->

Test whether a graph is a tree.

## Details

- A tree is connected and holds no cycle, so it has `n - 1` edges for `n` vertices.
- Direction is ignored, so a directed tree is tested as if its edges were undirected.
- The graph without vertices reports `false`.
- A path is a tree; a cycle is not.

## Examples

### Basic Examples

```ts
isTreeGraph(pathGraph(4)); // => true
isTreeGraph(cycleGraph(4)); // => false
```

## See Also

[`isPathGraph`](isPathGraph.md), [`treeGraph`](../t-u/treeGraph.md), [`isWeaklyConnectedGraph`](isWeaklyConnectedGraph.md).
