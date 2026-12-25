# transitiveReductionGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/graph-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/graph-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
transitiveReductionGraph(input: GraphInput): Graph
```

**See Also:** [`isMixedGraph`](../i-2/isMixedGraph.md) · [`isPathGraph`](../i-2/isPathGraph.md) · [`isSimpleGraph`](../i-2/isSimpleGraph.md) · [`isTreeGraph`](../i-2/isTreeGraph.md) · [`isUndirectedGraph`](../i-2/isUndirectedGraph.md) · [`reverseGraph`](../p-r/reverseGraph.md) · [`simpleGraph`](../s/simpleGraph.md) · [`transitiveClosureGraph`](transitiveClosureGraph.md)
<!-- END GENERATED -->

Transitive reduction: the fewest edges with the same reachability.

## Details

- For an acyclic directed graph the result is unique and is a subgraph of the input.
- A strongly connected component becomes a cycle, whose edges need not be edges of the input.
- An undirected graph becomes a spanning forest of its own edges, so a cycle loses one edge.
- [`transReduction`](transReduction.md) returns a matrix for a matrix input.

## Examples

### Basic Examples

```ts
numEdges(transitiveReductionGraph(digraph([0, 1, 0], [1, 2, 2]))); // => 2
numEdges(transitiveReductionGraph(cycleGraph(4))); // => 3
```

## See Also

[`transReduction`](transReduction.md), [`transitiveClosureGraph`](transitiveClosureGraph.md), [`condensation`](../c/condensation.md).
