# bellmanFord

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/traversal-centrality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/traversal-centrality.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bellmanFord(adjInput: NativeMatrixInput<number[][]>, source: number): BellmanFordResult
```

**See Also:** [`bfs`](bfs.md) · [`closenessCentrality`](../c/closenessCentrality.md) · [`dfs`](../d/dfs.md) · [`floydWarshall`](../f-2/floydWarshall.md) · [`harmonicCentrality`](../h/harmonicCentrality.md)
<!-- END GENERATED -->

Single-source shortest paths that accept negative edge weights.

## Details

- Relaxes every edge `|V| - 1` times and performs one more pass; an edge that still relaxes shows a reachable negative cycle.
- Returns `{ dist, hasNegativeCycle }`.
- The adjacency matrix is read as directed, and `Infinity` or `0` means no edge.
- The run time is `O(V E)`, which is `O(V^3)` on a dense matrix.

## Examples

### Basic Examples

```ts
const r = bellmanFord(
  [
    [0, 1, Infinity],
    [1, 0, 1],
    [Infinity, 1, 0],
  ],
  0
);
r.dist; // => [0,1,2]
r.hasNegativeCycle; // => false
```

## See Also

[`dijkstra`](../d/dijkstra.md), [`floydWarshall`](../f-2/floydWarshall.md), [`csgraphBellmanFord`](../c/csgraphBellmanFord.md).
