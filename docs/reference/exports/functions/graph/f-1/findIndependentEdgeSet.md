# findIndependentEdgeSet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/matching-tours.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/matching-tours.ts)

**Surfaces:** functions export

**Usage**

```ts
findIndependentEdgeSet(input: GraphInput, options: IndependentEdgeSetOptions = {}): EdgePair[]
```

**See Also:** [`findEdgeCover`](findEdgeCover.md) · [`findPostmanTour`](findPostmanTour.md) · [`maximumBipartiteMatching`](../m-o/maximumBipartiteMatching.md)
<!-- END GENERATED -->

Maximum matching: edges that share no vertex.

## Details

- Runs Edmonds' blossom algorithm, so a non-bipartite graph is handled as well as a bipartite one.
- Returns `[u, v]` pairs with `u < v`, sorted by `u`.
- `options` selects the cardinality or the weight objective.
- Direction and loops are ignored, so a loop never joins a matching.

## Examples

### Basic Examples

```ts
findIndependentEdgeSet(petersenGraph()).length; // => 5
findIndependentEdgeSet(cycleGraph(4)).length; // => 2
```

## See Also

[`isIndependentEdgeSet`](../i-1/isIndependentEdgeSet.md), [`findEdgeCover`](findEdgeCover.md), [`maximumBipartiteMatching`](../m-o/maximumBipartiteMatching.md).
