# closenessCentrality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/traversal-centrality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/traversal-centrality.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
closenessCentrality(input: number[][]): number[]
closenessCentrality(input: VectorMatrix): OutputMatrix
```

**See Also:** [`bellmanFord`](../a-b/bellmanFord.md) · [`bfs`](../a-b/bfs.md) · [`dfs`](../d/dfs.md) · [`floydWarshall`](../f-2/floydWarshall.md) · [`harmonicCentrality`](../h/harmonicCentrality.md)
<!-- END GENERATED -->

Closeness centrality with the networkx convention for disconnected graphs.

## Details

- Computes `((r - 1) / (n - 1)) * ((r - 1) / sum(d))`, where `r` counts the vertices that reach `u` and `sum(d)` sums their distances to `u`.
- A connected graph reduces the value to `(n - 1) / sum(d)`, and an isolated vertex scores `0`.
- A directed graph measures the incoming distance to `u`, which is the networkx default.
- The matrix is read as directed.

## Examples

### Basic Examples

```ts
closenessCentrality([
  [0, 1, Infinity],
  [1, 0, 1],
  [Infinity, 1, 0],
]); // => [0.6666666666666666,1,0.6666666666666666]
```

## See Also

[`harmonicCentrality`](../h/harmonicCentrality.md), [`radialityCentrality`](../p-r/radialityCentrality.md), [`degreeCentrality`](../d/degreeCentrality.md).
