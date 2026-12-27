# graphSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-combinators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-combinators.ts)

**Surfaces:** functions export

**Usage**

```ts
graphSum(first: GraphInput, second: GraphInput, ...rest: GraphInput[]): Graph
```

**See Also:** [`graphComplement`](graphComplement.md) · [`graphDifference`](graphDifference.md) · [`graphDisjointUnion`](graphDisjointUnion.md) · [`graphIntersection`](graphIntersection.md) · [`graphJoin`](graphJoin.md) · [`graphPower`](graphPower.md) · [`graphProduct`](graphProduct.md) · [`lineGraph`](../j-l/lineGraph.md)
<!-- END GENERATED -->

Sum of graphs: all edges of all inputs on the vertex indices `0 .. max(n) - 1`.

## Details

- Vertices match by index and names are dropped.
- An edge that several inputs hold becomes parallel edges, so the adjacency matrix of the sum is the sum of the input matrices, zero-padded when the sizes differ.
- The result is directed when any input is directed; an undirected edge of an input then becomes two arcs.

## Examples

### Basic Examples

```ts
numEdges(graphSum(pathGraph(3), pathGraph(3))); // => 4
```

## See Also

[`graphUnion`](../g-2/graphUnion.md), [`graphDisjointUnion`](graphDisjointUnion.md), [`graphJoin`](graphJoin.md).
