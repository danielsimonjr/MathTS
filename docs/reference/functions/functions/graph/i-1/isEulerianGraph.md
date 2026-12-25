# isEulerianGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isEulerianGraph(input: GraphInput): boolean
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Test whether a graph is Eulerian.

## Details

- An undirected graph is Eulerian when it is connected and every vertex has an even degree, so a closed trail uses each edge once.
- A directed graph is Eulerian when it is strongly connected and every vertex has equal in-degree and out-degree.
- An isolated vertex next to other vertices breaks connectivity, so such a graph is not Eulerian.
- The graph without vertices reports `false`.

## Examples

### Basic Examples

```ts
isEulerianGraph(cycleGraph(4)); // => true
isEulerianGraph(pathGraph(4)); // => false
```

## See Also

[`findEulerianCycle`](../f-1/findEulerianCycle.md), [`isHamiltonianGraph`](isHamiltonianGraph.md), [`hasCycles`](../h/hasCycles.md).
