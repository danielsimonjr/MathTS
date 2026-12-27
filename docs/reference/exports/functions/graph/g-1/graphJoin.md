# graphJoin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-combinators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-combinators.ts)

**Surfaces:** functions export

**Usage**

```ts
graphJoin(first: GraphInput, second: GraphInput, ...rest: GraphInput[]): Graph
```

**See Also:** [`graphComplement`](graphComplement.md) · [`graphDifference`](graphDifference.md) · [`graphDisjointUnion`](graphDisjointUnion.md) · [`graphIntersection`](graphIntersection.md) · [`graphPower`](graphPower.md) · [`graphProduct`](graphProduct.md) · [`graphSum`](graphSum.md) · [`lineGraph`](../j-l/lineGraph.md)
<!-- END GENERATED -->

Disjoint union plus every edge between vertices of different graphs.

## Details

- The inputs sit side by side, and each vertex of one input joins every vertex of every other input.
- When any input is directed the new edges run both ways.
- `graphJoin(graph(1), cycleGraph(n))` is the wheel with `n` spokes.

## Examples

### Basic Examples

```ts
numNodes(graphJoin(graph(1), cycleGraph(5))); // => 6
numEdges(graphJoin(graph(1), cycleGraph(5))); // => 10
```

## See Also

[`graphDisjointUnion`](graphDisjointUnion.md), [`wheelGraph`](../w-y/wheelGraph.md), [`graphSum`](graphSum.md).
