# FindKClique

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
FindKClique(graph: CliqueGraphInput, k: number, opts?: FindKCliqueOptions): (string | number)[][]
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md) · [`MinimalBy`](../m-o/MinimalBy.md)
<!-- END GENERATED -->

All k-cliques of a graph (Wolfram `FindKClique`).

## Details

- `FindKClique(graph, k, opts?)` enumerates the complete subgraphs of `k` mutually adjacent vertices (`CliqueGraphInput` an adjacency matrix or edge list; `opts` follows `FindKCliqueOptions` for an edge-count bound) and returns the sorted vertex lists.

## Examples

### Basic Examples

```ts
FindKClique(
  [
    [0, 1, 1, 0],
    [1, 0, 1, 1],
    [1, 1, 0, 1],
    [0, 1, 1, 0],
  ],
  3
); // => [[0, 1, 2]]
```

## See Also

[`ClusteringMeasurements`](../a-c/ClusteringMeasurements.md) measures clusters of points rather than graph cliques.
