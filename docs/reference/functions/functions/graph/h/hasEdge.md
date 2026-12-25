# hasEdge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
hasEdge(input: GraphInput, edge: Exclude<GraphEdgeRef, number>): boolean
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Test whether a graph holds an edge.

## Details

- Accepts a `[from, to]` pair or an object with `from` and `to`.
- In a directed graph the direction must match, so the reversed pair reports `false`.
- An endpoint outside the graph reports `false` rather than throwing.

## Examples

### Basic Examples

```ts
hasEdge(cycleGraph(4), [0, 1]); // => true
hasEdge(cycleGraph(4), [0, 2]); // => false
```

## See Also

[`edgeIndex`](../e/edgeIndex.md), [`findEdge`](../f-1/findEdge.md), [`edgeList`](../e/edgeList.md).
