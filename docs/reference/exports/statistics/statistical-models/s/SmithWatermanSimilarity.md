# SmithWatermanSimilarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
SmithWatermanSimilarity(a: string | readonly unknown[], b: string | readonly unknown[], opts?: SmithWatermanOptions & { returnAlignment?: false; }): number
SmithWatermanSimilarity(a: string | readonly unknown[], b: string | readonly unknown[], opts: SmithWatermanOptions & { returnAlignment: true; }): SmithWatermanAlignment
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md)
<!-- END GENERATED -->

Smith-Waterman local alignment of two sequences.

## Details

- `SmithWatermanSimilarity(a, b, opts?)` returns the maximum score of any local (non-extending) alignment, with the default scores `matchScore: 1`, `mismatchScore: -1`, `gapPenalty: -1` (and `opts.ignoreCase`); a score of `0` is the no-alignment baseline.
- `{ returnAlignment: true }` returns `{ score, startA, endA, startB, endB, alignA, alignB }` with the aligned slices (1-based starts, `null` marking a gap) instead.

## Examples

### Basic Examples

```ts
SmithWatermanSimilarity('ab', 'xb'); // => 1
SmithWatermanSimilarity('AABEF', 'ABGGG', { returnAlignment: true }).alignA; // => ['A', 'B']
```

## See Also

[`NeedlemanWunschSimilarity`](../../spatial-clustering/i-p/NeedlemanWunschSimilarity.md) aligns the whole sequences instead.
