# minWeightFullBipartiteMatching

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/csgraph-reordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/csgraph-reordering.ts)

**Surfaces:** functions export

**Usage**

```ts
minWeightFullBipartiteMatching(matrix: NativeMatrixInput<number[][]>, options: FullBipartiteMatchingOptions = {}): FullBipartiteMatchingResult
```

**See Also:** [`reverseCuthillMckee`](../p-r/reverseCuthillMckee.md) · [`structuralRank`](../s/structuralRank.md) · [`yen`](../w-y/yen.md)
<!-- END GENERATED -->

Full matching of smallest total weight in a sparse weighted bipartite graph.

## Details

- Every row or every column, whichever side is smaller, gets a partner.
- The matrix is sparse: an entry `0` means no edge, which is the difference from [`hungarian`](../h/hungarian.md).
- Returns the matched pairs as row and column index arrays.
- No full matching throws `RangeError`.

## Examples

### Basic Examples

```ts
minWeightFullBipartiteMatching([
  [3, 1],
  [2, 0],
]).rowInd; // => [0,1]
```

## See Also

[`hungarian`](../h/hungarian.md), [`linearSumAssignment`](../j-l/linearSumAssignment.md), [`maximumBipartiteMatching`](maximumBipartiteMatching.md).
