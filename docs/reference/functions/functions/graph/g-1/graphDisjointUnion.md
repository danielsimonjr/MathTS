# graphDisjointUnion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-combinators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-combinators.ts)

**Surfaces:** functions export

**Usage**

```ts
graphDisjointUnion(...graphs: GraphInput[]): Graph
```

**See Also:** [`graphComplement`](graphComplement.md) · [`graphDifference`](graphDifference.md) · [`graphIntersection`](graphIntersection.md) · [`graphJoin`](graphJoin.md) · [`graphPower`](graphPower.md) · [`graphProduct`](graphProduct.md) · [`graphSum`](graphSum.md) · [`lineGraph`](../j-l/lineGraph.md)
<!-- END GENERATED -->

Place graphs side by side with no shared vertex.

## Details

- The vertices of each graph follow those of the previous one, and each edge is shifted to its graph's offset.
- A name is kept when every name in the result is distinct, and dropped otherwise.
- The result is directed when any input is directed.
- An empty argument list throws `TypeError`.

## Examples

### Basic Examples

```ts
numNodes(graphDisjointUnion(cycleGraph(3), cycleGraph(3))); // => 6
numEdges(graphDisjointUnion(cycleGraph(3), cycleGraph(3))); // => 6
```

## See Also

[`graphJoin`](graphJoin.md), [`graphSum`](graphSum.md), [`graphUnion`](../g-2/graphUnion.md).
