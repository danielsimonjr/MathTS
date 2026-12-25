# reverseCuthillMckee

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/csgraph-reordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/csgraph-reordering.ts)

**Surfaces:** functions export

**Usage**

```ts
reverseCuthillMckee(input: GraphInput, options: ReverseCuthillMckeeOptions = {}): number[]
```

**See Also:** [`minWeightFullBipartiteMatching`](../m-o/minWeightFullBipartiteMatching.md) · [`structuralRank`](../s/structuralRank.md) · [`yen`](../w-y/yen.md)
<!-- END GENERATED -->

Reverse Cuthill–McKee ordering, which gives a sparse symmetric matrix a small bandwidth.

## Details

- Returns the permutation `p`, so row and column `i` of the reordered matrix are row and column `p[i]` of the input.
- A matrix that is not symmetric is ordered by the pattern of `A + A^T`.
- Vertices of equal degree are taken in index order, so the result is deterministic.
- The input may be a graph object or a square matrix.

## Examples

### Basic Examples

```ts
reverseCuthillMckee(
  graph([
    [0, 1, 0],
    [1, 0, 1],
    [0, 1, 0],
  ])
); // => [2,1,0]
```

## See Also

[`structuralRank`](../s/structuralRank.md), [`reorderNodes`](reorderNodes.md), [`graphLayout`](../g-1/graphLayout.md).
