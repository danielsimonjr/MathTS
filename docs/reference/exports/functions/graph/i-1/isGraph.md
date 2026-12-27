# isGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isGraph(value: unknown): value is Graph | Digraph
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Test whether a value is a graph object.

## Details

- Only a Graph or a Digraph object counts; an adjacency matrix and an edge list report `false`.
- The test reads the `isGraph` marker that every graph object carries.
- The guard narrows the type, so a caller can reach the graph accessors after it.

## Examples

### Basic Examples

```ts
isGraph(cycleGraph(3)); // => true
isGraph([
  [0, 1],
  [1, 0],
]); // => false
```

## See Also

[`isGraphLike`](../i-1/isGraphLike.md), [`graph`](../g-1/graph.md), [`digraph`](../d/digraph.md).
