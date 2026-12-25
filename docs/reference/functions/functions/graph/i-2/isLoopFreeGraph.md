# isLoopFreeGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isLoopFreeGraph(input: GraphInput): boolean
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Test whether a graph has no self-loop.

## Details

- Reports `true` when no edge joins a vertex to itself.
- A self-loop in a multigraph counts as a loop, whatever its weight.
- The argument may also be a square adjacency matrix, whose diagonal holds the loops.

## Examples

### Basic Examples

```ts
isLoopFreeGraph(cycleGraph(4)); // => true
isLoopFreeGraph(graph([0, 1], [0, 1])); // => false
```

## See Also

[`simplifyGraph`](../s/simplifyGraph.md), [`isEmptyGraph`](../i-1/isEmptyGraph.md), [`isSimpleGraph`](isSimpleGraph.md).
