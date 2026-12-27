# simpleGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/graph-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/graph-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
simpleGraph(input: GraphInput, options?: SimplifyGraphOptions): Graph
```

**See Also:** [`isMixedGraph`](../i-2/isMixedGraph.md) · [`isPathGraph`](../i-2/isPathGraph.md) · [`isSimpleGraph`](../i-2/isSimpleGraph.md) · [`isTreeGraph`](../i-2/isTreeGraph.md) · [`isUndirectedGraph`](../i-2/isUndirectedGraph.md) · [`reverseGraph`](../p-r/reverseGraph.md) · [`transitiveClosureGraph`](../t-u/transitiveClosureGraph.md) · [`transitiveReductionGraph`](../t-u/transitiveReductionGraph.md)
<!-- END GENERATED -->

The underlying simple graph (the Mathematica name of [`simplifyGraph`](simplifyGraph.md)).

## Details

- Removes every loop and keeps one edge per set of parallel edges.
- `options` selects which parallel edge is kept and whether loops are dropped.
- The function is the same object as `simplifyGraph`.
- A multigraph with one doubled pair loses exactly one edge.

## Examples

### Basic Examples

```ts
numEdges(simpleGraph(graph([0, 1, 1], [1, 2, 2]))); // => 2
```

## See Also

[`simplifyGraph`](simplifyGraph.md), [`isSimpleGraph`](../i-2/isSimpleGraph.md), [`isMultigraph`](../i-2/isMultigraph.md).
