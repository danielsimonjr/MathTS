# barabasiAlbertGraphDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-objects/graph-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-objects/graph-models.ts)

**Surfaces:** functions export

**Usage**

```ts
barabasiAlbertGraphDist(n: number, k: number): GraphDistribution
```

**See Also:** [`bernoulliGraphDist`](bernoulliGraphDist.md) · [`degreeGraphDist`](degreeGraphDist.md)
<!-- END GENERATED -->

Barabasi-Albert preferential-attachment random graph.

## Details

- The graph starts as a triangle; each new vertex gets `k` edges (all edges while there are fewer than `k`) to different vertices, drawn with probabilities proportional to the vertex degrees before the step.
- Wolfram: `BarabasiAlbertGraphDistribution[n, k]` with the start `CycleGraph[3]`; `n` is an integer >= 3 and `k` a positive integer. The `pmf` takes the vertex labels as the order of arrival and is limited to steps with `k <= 22`.

## Examples

### Basic Examples

```ts
barabasiAlbertGraphDist(4, 1).pmf([
  [0, 1],
  [1, 2],
  [0, 2],
  [2, 3],
]); // => 0.3333333333333333
```

## See Also

[`bernoulliGraphDist`](bernoulliGraphDist.md) draws edges independently; [`degreeGraphDist`](degreeGraphDist.md) fixes the degrees.
