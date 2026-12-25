# graphDifference

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-combinators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-combinators.ts)

**Surfaces:** functions export

**Usage**

```ts
graphDifference(first: GraphInput, second: GraphInput, ...rest: GraphInput[]): Graph
```

**See Also:** [`graphComplement`](graphComplement.md) · [`graphDisjointUnion`](graphDisjointUnion.md) · [`graphIntersection`](graphIntersection.md) · [`graphJoin`](graphJoin.md) · [`graphPower`](graphPower.md) · [`graphProduct`](graphProduct.md) · [`graphSum`](graphSum.md) · [`lineGraph`](../j-l/lineGraph.md)
<!-- END GENERATED -->

Edges of the first graph that no other graph holds.

## Details

- The vertex set is the union of the inputs; vertices match by name when they carry names and by index otherwise.
- A surviving edge keeps its weight and attributes.
- An edge present in any later graph is removed.
- The result is directed when a directed input contributes an edge.

## Examples

### Basic Examples

```ts
const d = graphDifference(cycleGraph(4), pathGraph(4));
numNodes(d); // => 4
numEdges(d); // => 1
```

## See Also

[`graphIntersection`](graphIntersection.md), [`graphComplement`](graphComplement.md), [`graphUnion`](../g-2/graphUnion.md).
