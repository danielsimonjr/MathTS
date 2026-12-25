# graphIntersection

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-combinators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-combinators.ts)

**Surfaces:** functions export

**Usage**

```ts
graphIntersection(first: GraphInput, second: GraphInput, ...rest: GraphInput[]): Graph
```

**See Also:** [`graphComplement`](graphComplement.md) · [`graphDifference`](graphDifference.md) · [`graphDisjointUnion`](graphDisjointUnion.md) · [`graphJoin`](graphJoin.md) · [`graphPower`](graphPower.md) · [`graphProduct`](graphProduct.md) · [`graphSum`](graphSum.md) · [`lineGraph`](../j-l/lineGraph.md)
<!-- END GENERATED -->

Edges that every graph holds.

## Details

- The vertex set is the union of the inputs; vertices match by name when they carry names and by index otherwise.
- Weights and attributes come from the first graph, and parallel edges are merged.
- An edge absent from any input is dropped.

## Examples

### Basic Examples

```ts
numEdges(graphIntersection(pathGraph(4), cycleGraph(4))); // => 3
```

## See Also

[`graphDifference`](graphDifference.md), [`graphUnion`](../g-2/graphUnion.md), [`booleanGraph`](../a-b/booleanGraph.md).
