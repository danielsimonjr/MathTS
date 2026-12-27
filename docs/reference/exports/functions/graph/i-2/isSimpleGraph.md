# isSimpleGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/graph-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/graph-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
isSimpleGraph(input: GraphInput): boolean
```

**See Also:** [`isMixedGraph`](isMixedGraph.md) · [`isPathGraph`](isPathGraph.md) · [`isTreeGraph`](isTreeGraph.md) · [`isUndirectedGraph`](isUndirectedGraph.md) · [`reverseGraph`](../p-r/reverseGraph.md) · [`simpleGraph`](../s/simpleGraph.md) · [`transitiveClosureGraph`](../t-u/transitiveClosureGraph.md) · [`transitiveReductionGraph`](../t-u/transitiveReductionGraph.md)
<!-- END GENERATED -->

Test whether a graph has neither a loop nor a parallel edge.

## Details

- Reports `true` when every edge joins two different vertices and no pair of vertices carries two edges.
- Opposite edges of a directed graph are not parallel, so a two-cycle is simple.
- [`simplifyGraph`](../s/simplifyGraph.md) removes the loops and the parallel copies.

## Examples

### Basic Examples

```ts
isSimpleGraph(cycleGraph(4)); // => true
isSimpleGraph(graph([0, 1], [0, 1])); // => false
```

## See Also

[`simplifyGraph`](../s/simplifyGraph.md), [`simpleGraph`](../s/simpleGraph.md), [`isMultigraph`](isMultigraph.md).
