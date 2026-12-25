# edgeContract

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeContract(input: GraphInput, edges: GraphEdgeRef | readonly GraphEdgeRef[], options: GraphContractOptions = {}): Graph
```

**See Also:** [`edgeDelete`](edgeDelete.md) · [`edgeIndex`](edgeIndex.md) · [`edgeList`](edgeList.md) · [`edgeRules`](edgeRules.md) · [`edgeTaggedGraph`](edgeTaggedGraph.md) · [`edgeTags`](edgeTags.md) · [`edgeWeight`](edgeWeight.md) · [`hasEdge`](../h/hasEdge.md)
<!-- END GENERATED -->

Contract edges: merge the endpoints of each edge and drop the edge.

## Details

- The merged vertex takes the index, name and attributes of its member with the smallest index, and the later vertices move down by one.
- An edge that the contraction creates in place of the contracted edge is kept, so a four-cycle contracted on one edge becomes a triangle with a parallel pair.
- `options` selects how the parallel edges that the contraction creates are treated.
- An edge that does not exist throws `RangeError`.

## Examples

### Basic Examples

```ts
const c = edgeContract(cycleGraph(4), [0, 1]);
numNodes(c); // => 3
numEdges(c); // => 3
c.edges.map((e) => [e.from, e.to]); // => [[0,1],[1,2],[0,2]]
```

## See Also

[`edgeDelete`](edgeDelete.md), [`vertexContract`](../v-1/vertexContract.md), [`simplifyGraph`](../s/simplifyGraph.md).
