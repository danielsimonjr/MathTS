# SequencePosition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
SequencePosition<T>(list: string | readonly T[], pattern: string | readonly T[] | RegExp | RegularExpressionObject | ((window: readonly T[]) => boolean), opts?: SequenceMatchOptions): [number, number][]
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md)
<!-- END GENERATED -->

Spans of every pattern match in a list or string.

## Details

- `SequencePosition(list, pattern, opts?)` returns the 1-based `[start, end]` pair per match (a string list takes a string, `RegExp` or `RegularExpression` pattern; an array list takes a sub-list or a predicate window), with `opts` carrying `overlaps` and a fixed window length (`SequenceMatchOptions`).

## Examples

### Basic Examples

```ts
SequencePosition('abcabc', 'bc'); // => [[1, 2], [4, 5]]
```

## See Also

[`SequenceCases`](SequenceCases.md) extracts the matched content, and [`SequenceCount`](../s/SequenceCount.md) their number.
