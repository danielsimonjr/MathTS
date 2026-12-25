# LongestCommonSubsequence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
LongestCommonSubsequence(a: string, b: string): string
LongestCommonSubsequence<T>(a: readonly T[], b: readonly T[]): T[]
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`MaximalBy`](../m-o/MaximalBy.md) · [`MinimalBy`](../m-o/MinimalBy.md)
<!-- END GENERATED -->

Longest common subsequence of two sequences.

## Details

- `LongestCommonSubsequence(a, b)` returns the longest subsequence of `a` and `b` — for two strings a string, for two arrays an array. Equal-length ties keep the first path the dynamic program finds.

## Examples

### Basic Examples

```ts
LongestCommonSubsequence('ABCBDAB', 'BDCABA'); // => 'BDAB'
```

## See Also

[`NeedlemanWunschSimilarity`](../../spatial-clustering/i-p/NeedlemanWunschSimilarity.md) scores an optimal alignment instead of the shared letters.
