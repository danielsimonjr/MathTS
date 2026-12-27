# graphComplement

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-combinators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-combinators.ts)

**Surfaces:** functions export

**Usage**

```ts
graphComplement(input: GraphInput): Graph
```

**See Also:** [`graphDifference`](graphDifference.md) · [`graphDisjointUnion`](graphDisjointUnion.md) · [`graphIntersection`](graphIntersection.md) · [`graphJoin`](graphJoin.md) · [`graphPower`](graphPower.md) · [`graphProduct`](graphProduct.md) · [`graphSum`](graphSum.md) · [`lineGraph`](../j-l/lineGraph.md)
<!-- END GENERATED -->

Complement of a graph: the same vertices and exactly the missing edges.

## Details

- The complement is read on the underlying simple graph, so parallel edges and self-loops do not affect it, and the result has no loop and unit weights.
- The result is directed when the input is directed.
- The complement of a complete graph has no edge, and the complement of an edgeless graph is complete.

## Examples

### Basic Examples

```ts
numEdges(graphComplement(completeGraph(4))); // => 0
numEdges(graphComplement(pathGraph(3))); // => 1
```

## See Also

[`graphUnion`](../g-2/graphUnion.md), [`graphDifference`](graphDifference.md), [`completeGraph`](../c/completeGraph.md).
