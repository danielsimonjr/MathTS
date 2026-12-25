# SequenceCases

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
SequenceCases(list: string, pattern: string | RegExp | RegularExpressionObject, opts?: SequenceMatchOptions): string[]
SequenceCases<T>(list: readonly T[], pattern: readonly T[] | ((window: readonly T[]) => boolean), opts?: SequenceMatchOptions): T[][]
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md)
<!-- END GENERATED -->

Sub-lists matching a pattern (Wolfram `SequenceCases`).

## Details

- `SequenceCases(list, pattern, opts?)` extracts every run of the input that matches: a string list takes a string, `RegExp` or `RegularExpression` pattern; an array list takes a sub-list or a predicate over a candidate window. `opts` follows `SequenceMatchOptions` (`overlaps`, a fixed window length).

## Examples

### Basic Examples

```ts
SequenceCases(['a', 'b', 'a'], ['a']); // => [['a'], ['a']]
```

## See Also

[`SequencePosition`](SequencePosition.md) reports the spans instead of the content, and [`SequenceCount`](../s/SequenceCount.md) their number.
