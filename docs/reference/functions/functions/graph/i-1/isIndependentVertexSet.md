# isIndependentVertexSet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isIndependentVertexSet(input: GraphInput, vertices: readonly GraphNodeRef[]): boolean
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Test whether no two of the given vertices are adjacent.

## Details

- Edge direction is ignored, so a directed graph is tested as if its edges were undirected.
- A vertex with a loop is adjacent to itself, so a set that holds it reports `false`.
- A vertex outside the graph reports `false`, and a value that is not an array throws `TypeError`.

## Examples

### Basic Examples

```ts
isIndependentVertexSet(cycleGraph(4), [1, 3]); // => true
isIndependentVertexSet(cycleGraph(4), [0, 1]); // => false
```

## See Also

[`findIndependentVertexSet`](../f-1/findIndependentVertexSet.md), [`findVertexCover`](../f-1/findVertexCover.md), [`maxClique`](../m-o/maxClique.md).
