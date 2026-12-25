# findEdgeCover

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/matching-tours.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/matching-tours.ts)

**Surfaces:** functions export

**Usage**

```ts
findEdgeCover(input: GraphInput): EdgePair[]
```

**See Also:** [`findIndependentEdgeSet`](findIndependentEdgeSet.md) · [`findPostmanTour`](findPostmanTour.md) · [`maximumBipartiteMatching`](../m-o/maximumBipartiteMatching.md)
<!-- END GENERATED -->

Minimum edge cover: the fewest edges that touch every vertex.

## Details

- By Gallai's theorem the cover holds `n - m` edges, where `m` is the size of a maximum matching.
- Returns `[from, to]` pairs, and `[]` when a vertex has no edge, because then no cover exists.
- An isolated vertex therefore makes the answer empty rather than short.
- The matching is read by [`findIndependentEdgeSet`](findIndependentEdgeSet.md).

## Examples

### Basic Examples

```ts
findEdgeCover(cycleGraph(4)); // => [[0,1],[2,3]]
```

## See Also

[`isEdgeCover`](../i-1/isEdgeCover.md), [`findIndependentEdgeSet`](findIndependentEdgeSet.md), [`findVertexCover`](findVertexCover.md).
