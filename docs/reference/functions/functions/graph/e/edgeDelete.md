# edgeDelete

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeDelete(input: GraphInput, edges: GraphEdgeRef | readonly GraphEdgeRef[]): Graph
```

**See Also:** [`edgeContract`](edgeContract.md) · [`edgeIndex`](edgeIndex.md) · [`edgeList`](edgeList.md) · [`edgeRules`](edgeRules.md) · [`edgeTaggedGraph`](edgeTaggedGraph.md) · [`edgeTags`](edgeTags.md) · [`edgeWeight`](edgeWeight.md) · [`hasEdge`](../h/hasEdge.md)
<!-- END GENERATED -->

Delete edges and keep every vertex.

## Details

- An endpoint pair deletes every parallel edge between the two vertices; an edge index deletes one stored edge.
- The vertices stay, so [`numNodes`](../m-o/numNodes.md) is unchanged and a vertex may be left isolated.
- An edge that does not exist throws `RangeError`.
- [`rmEdge`](../p-r/rmEdge.md) is the MATLAB-named counterpart.

## Examples

### Basic Examples

```ts
numEdges(edgeDelete(cycleGraph(4), [0, 1])); // => 3
```

## See Also

[`rmEdge`](../p-r/rmEdge.md), [`edgeContract`](edgeContract.md), [`edgeAdd`](edgeAdd.md).
