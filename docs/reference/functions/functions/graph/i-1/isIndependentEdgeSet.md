# isIndependentEdgeSet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isIndependentEdgeSet(input: GraphInput, edges: GraphEdgeRef | readonly GraphEdgeRef[]): boolean
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Test whether a set of edges is a matching.

## Details

- Every reference must be an edge of the graph, and no two of them may share a vertex.
- A loop is never part of a matching.
- A two-number array is read as one `[from, to]` pair.

## Examples

### Basic Examples

```ts
isIndependentEdgeSet(cycleGraph(4), [
  [0, 1],
  [2, 3],
]); // => true
isIndependentEdgeSet(cycleGraph(4), [
  [0, 1],
  [1, 2],
]); // => false
```

### Possible Issues

A loop uses the same vertex twice. It fails the matching test even when it is the only candidate.

```ts
const g = graph([0, 0], [0, 1]);
isIndependentEdgeSet(g, [0, 0]); // => false
isIndependentEdgeSet(g, [0, 1]); // => true
```

## See Also

[`findIndependentEdgeSet`](../f-1/findIndependentEdgeSet.md), [`maximumBipartiteMatching`](../m-o/maximumBipartiteMatching.md), [`isIndependentVertexSet`](isIndependentVertexSet.md).
