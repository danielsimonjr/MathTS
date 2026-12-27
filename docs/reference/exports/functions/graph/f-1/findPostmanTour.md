# findPostmanTour

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/matching-tours.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/matching-tours.ts)

**Surfaces:** functions export

**Usage**

```ts
findPostmanTour(input: GraphInput): number[]
```

**See Also:** [`findEdgeCover`](findEdgeCover.md) · [`findIndependentEdgeSet`](findIndependentEdgeSet.md) · [`maximumBipartiteMatching`](../m-o/maximumBipartiteMatching.md)
<!-- END GENERATED -->

Shortest closed walk that uses every edge at least once (the Chinese postman problem).

## Details

- An undirected graph pairs its odd vertices by a minimum-weight perfect matching of their distances; a directed graph removes the degree imbalance by a minimum-cost flow.
- An Eulerian cycle of the graph with the repeated edges is the tour, so the first vertex repeats at the end.
- Edge weights are lengths, and a negative weight throws `RangeError`.
- Returns `[]` when no tour exists: no edges, edges in different components, or, for a directed graph, no strong connectivity.

## Examples

### Basic Examples

```ts
findPostmanTour(pathGraph(3)); // => [0,1,2,1,0]
findPostmanTour(cycleGraph(4)).length; // => 5
```

## See Also

[`findEulerianCycle`](findEulerianCycle.md), [`isEulerianGraph`](../i-1/isEulerianGraph.md), [`findHamiltonianCycle`](findHamiltonianCycle.md).
