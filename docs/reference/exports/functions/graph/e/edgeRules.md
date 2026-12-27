# edgeRules

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeRules(input: GraphInput): [GraphNodeRef, GraphNodeRef][]
```

**See Also:** [`edgeContract`](edgeContract.md) · [`edgeDelete`](edgeDelete.md) · [`edgeIndex`](edgeIndex.md) · [`edgeList`](edgeList.md) · [`edgeTaggedGraph`](edgeTaggedGraph.md) · [`edgeTags`](edgeTags.md) · [`edgeWeight`](edgeWeight.md) · [`hasEdge`](../h/hasEdge.md)
<!-- END GENERATED -->

Edges of a graph as `[from, to]` pairs.

## Details

- A named vertex is given by its name and an unnamed vertex by its index, so `graph({ edges: edgeRules(g) })` rebuilds the edge set.
- One pair per edge, in stored order, with parallel edges repeated.
- The weights are not part of a pair; [`edgeWeight`](edgeWeight.md) reports them.

## Examples

### Basic Examples

```ts
edgeRules(cycleGraph(4)); // => [[0,1],[1,2],[2,3],[0,3]]
```

## See Also

[`edgeList`](edgeList.md), [`setEdgeWeight`](../s/setEdgeWeight.md), [`edgeTags`](edgeTags.md).
