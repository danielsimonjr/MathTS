# harmonicCentrality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/traversal-centrality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/traversal-centrality.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
harmonicCentrality(input: number[][]): number[]
harmonicCentrality(input: VectorMatrix): OutputMatrix
```

**See Also:** [`bellmanFord`](../a-b/bellmanFord.md) · [`bfs`](../a-b/bfs.md) · [`closenessCentrality`](../c/closenessCentrality.md) · [`dfs`](../d/dfs.md) · [`floydWarshall`](../f-2/floydWarshall.md)
<!-- END GENERATED -->

Harmonic centrality: the sum of the reciprocal distances to every other vertex.

## Details

- Computes `sum over v != u of 1 / d(v, u)`, so an unreachable vertex adds `0` and no normalization is needed.
- A directed graph sums the incoming distances, which is the networkx default.
- The middle vertex of a path of three reaches both of its neighbours at distance one, so it scores `2`.
- The matrix is read as directed.

## Examples

### Basic Examples

```ts
harmonicCentrality([
  [0, 1, Infinity],
  [1, 0, 1],
  [Infinity, 1, 0],
]); // => [1.5,2,1.5]
```

## See Also

[`closenessCentrality`](../c/closenessCentrality.md), [`radialityCentrality`](../p-r/radialityCentrality.md), [`statusCentrality`](../s/statusCentrality.md).
