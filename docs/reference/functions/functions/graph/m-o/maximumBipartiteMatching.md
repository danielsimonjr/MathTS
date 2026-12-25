# maximumBipartiteMatching

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/matching-tours.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/matching-tours.ts)

**Surfaces:** functions export

**Usage**

```ts
maximumBipartiteMatching(input: NativeMatrixInput<number[][]>, options: MaximumBipartiteMatchingOptions = {}): number[]
```

**See Also:** [`findEdgeCover`](../f-1/findEdgeCover.md) · [`findIndependentEdgeSet`](../f-1/findIndependentEdgeSet.md) · [`findPostmanTour`](../f-1/findPostmanTour.md)
<!-- END GENERATED -->

Maximum matching of a bipartite graph given by its biadjacency matrix.

## Details

- Rows and columns are the two sides; every finite non-zero entry is an edge and its value does not matter.
- Returns, for each column, its row (default), or for each row its column under `options`; `-1` marks an unmatched vertex.
- The size is maximal, but which maximum matching is returned can differ from SciPy.
- The matrix may be rectangular, and a sparse MathTS matrix is accepted.

## Examples

### Basic Examples

```ts
maximumBipartiteMatching([
  [1, 1],
  [1, 0],
]); // => [1,0]
```

## See Also

[`findIndependentEdgeSet`](../f-1/findIndependentEdgeSet.md), [`isBipartiteGraph`](../i-1/isBipartiteGraph.md), [`matchPairs`](matchPairs.md).
