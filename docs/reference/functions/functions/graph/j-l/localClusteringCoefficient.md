# localClusteringCoefficient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
localClusteringCoefficient(input: GraphInput): number[]
localClusteringCoefficient(input: GraphInput, vertex: GraphNodeRef): number
localClusteringCoefficient(input: GraphInput, vertex?: GraphNodeRef): number[] | number
```

**See Also:** [`graphCenter`](../g-1/graphCenter.md) · [`graphDensity`](../g-1/graphDensity.md) · [`graphHub`](../g-1/graphHub.md) · [`graphLinkEfficiency`](../g-1/graphLinkEfficiency.md) · [`graphPeriphery`](../g-1/graphPeriphery.md) · [`graphRadius`](../g-1/graphRadius.md) · [`graphReciprocity`](../g-1/graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md)
<!-- END GENERATED -->

Local clustering coefficient: the share of neighbour pairs that are adjacent.

## Details

- Returns one value per vertex, or the value of one vertex when `vertex` is given.
- A vertex with fewer than two neighbours reports `0`.
- In a directed graph the neighbours of `v` are its successors, and the ordered pairs of successors joined by an edge count.
- Every vertex of a complete graph reports `1` and every vertex of a tree reports `0`.

## Examples

### Basic Examples

```ts
localClusteringCoefficient(completeGraph(4)); // => [1,1,1,1]
localClusteringCoefficient(pathGraph(4)); // => [0,0,0,0]
localClusteringCoefficient(completeGraph(3), 0); // => 1
```

## See Also

[`meanClusteringCoefficient`](../m-o/meanClusteringCoefficient.md), [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md), [`neighbors`](../m-o/neighbors.md).
