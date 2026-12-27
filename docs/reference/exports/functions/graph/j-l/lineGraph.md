# lineGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-combinators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-combinators.ts)

**Surfaces:** functions export

**Usage**

```ts
lineGraph(input: GraphInput): Graph
```

**See Also:** [`graphComplement`](../g-1/graphComplement.md) · [`graphDifference`](../g-1/graphDifference.md) · [`graphDisjointUnion`](../g-1/graphDisjointUnion.md) · [`graphIntersection`](../g-1/graphIntersection.md) · [`graphJoin`](../g-1/graphJoin.md) · [`graphPower`](../g-1/graphPower.md) · [`graphProduct`](../g-1/graphProduct.md) · [`graphSum`](../g-1/graphSum.md)
<!-- END GENERATED -->

Line graph: one vertex per edge of the input.

## Details

- For an undirected graph two vertices are adjacent when their edges share an endpoint.
- For a directed graph there is an edge from `e` to `f` when `e` ends where `f` starts.
- Vertex `i` stands for edge `i` and carries its endpoints in `attributes.edge`.
- The line graph of a cycle is a cycle of the same length.

## Examples

### Basic Examples

```ts
const l = lineGraph(cycleGraph(4));
numNodes(l); // => 4
numEdges(l); // => 4
l.nodes[0].attributes.edge; // => [0,1]
```

## See Also

[`edgeList`](../e/edgeList.md), [`graphProduct`](../g-1/graphProduct.md), [`incidenceGraph`](../i-1/incidenceGraph.md).
