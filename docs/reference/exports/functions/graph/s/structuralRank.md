# structuralRank

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/csgraph-reordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/csgraph-reordering.ts)

**Surfaces:** functions export

**Usage**

```ts
structuralRank(matrix: NativeMatrixInput<number[][]>): number
```

**See Also:** [`minWeightFullBipartiteMatching`](../m-o/minWeightFullBipartiteMatching.md) · [`reverseCuthillMckee`](../p-r/reverseCuthillMckee.md) · [`yen`](../w-y/yen.md)
<!-- END GENERATED -->

Structural rank: the largest rank a matrix with this pattern of non-zero entries can have.

## Details

- Equals the size of a maximum matching between rows and columns, and bounds the numeric rank from above.
- The matrix may be rectangular, so a square matrix of ones reports its order even though its numeric rank is `1`.
- An entry of `0` means no edge in the bipartite graph of rows and columns.

## Examples

### Basic Examples

```ts
structuralRank([
  [1, 1],
  [1, 1],
]); // => 2
structuralRank([
  [1, 0],
  [0, 1],
]); // => 2
```

## See Also

[`maximumBipartiteMatching`](../m-o/maximumBipartiteMatching.md), [`reverseCuthillMckee`](../p-r/reverseCuthillMckee.md), [`minWeightFullBipartiteMatching`](../m-o/minWeightFullBipartiteMatching.md).
