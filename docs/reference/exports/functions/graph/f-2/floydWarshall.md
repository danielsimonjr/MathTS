# floydWarshall

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/traversal-centrality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/traversal-centrality.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
floydWarshall(input: number[][]): number[][]
floydWarshall(input: VectorMatrix): OutputMatrix
```

**See Also:** [`bellmanFord`](../a-b/bellmanFord.md) · [`bfs`](../a-b/bfs.md) · [`closenessCentrality`](../c/closenessCentrality.md) · [`dfs`](../d/dfs.md) · [`harmonicCentrality`](../h/harmonicCentrality.md)
<!-- END GENERATED -->

All-pairs shortest-path distances by the Floyd–Warshall algorithm.

## Details

- An entry is `0` on the diagonal, the edge weight where a finite non-zero edge exists, and `Infinity` otherwise.
- Negative edge weights are allowed; a negative diagonal value after the triple loop shows a negative cycle through that vertex, which the call does not flag.
- The run time is `O(V^3)`, and the matrix is read as directed.
- [`bellmanFord`](../a-b/bellmanFord.md) detects a negative cycle explicitly.

## Examples

### Basic Examples

```ts
floydWarshall([
  [0, 1, Infinity],
  [1, 0, 1],
  [Infinity, 1, 0],
])[0][2]; // => 2
```

## See Also

[`bellmanFord`](../a-b/bellmanFord.md), [`dijkstra`](../d/dijkstra.md), [`csgraphShortestPath`](../c/csgraphShortestPath.md).
