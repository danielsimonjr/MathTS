# louvainCommunities

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/community-coloring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/community-coloring.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
louvainCommunities(adjInput: NativeMatrixInput<number[][]>): number[][]
```

**See Also:** [`graphColoring`](../g-1/graphColoring.md) · [`isIsomorphic`](../i-1/isIsomorphic.md) · [`katzCentrality`](katzCentrality.md) · [`maxClique`](../m-o/maxClique.md)
<!-- END GENERATED -->

Louvain modularity-maximization community detection.

## Details

- Alternates a local-moving phase with an aggregation phase until no vertex moves.
- The method is deterministic, so the same matrix always gives the same partition, though the partition need not be the global optimum.
- The matrix is read as a weighted undirected adjacency matrix, where `0` means no edge.
- Every vertex appears in exactly one group.

## Examples

### Basic Examples

```ts
louvainCommunities([
  [0, 1, 1, 0],
  [1, 0, 1, 0],
  [1, 1, 0, 1],
  [0, 0, 1, 0],
]); // => [[0,1],[2,3]]
```

## See Also

[`findGraphPartition`](../f-1/findGraphPartition.md), [`connectedGraphComponents`](../c/connectedGraphComponents.md), [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md).
