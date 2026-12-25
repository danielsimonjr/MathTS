# RegularExpression

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
RegularExpression(pattern: string, flags?: string): RegularExpressionObject
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md)
<!-- END GENERATED -->

Reusable named regular-expression object.

## Details

- `RegularExpression(pattern, flags?)` builds the frozen `RegularExpressionObject` carrying `kind`, `pattern`, `flags` and the compiled `regex` (a standard `RegExp`); [`SequenceCases`](../s/SequenceCases.md) and [`SequencePosition`](../s/SequencePosition.md) accept it wherever a pattern is named.

## Examples

### Basic Examples

```ts
const r = RegularExpression('[a-z]+');
[r.pattern, r.flags]; // => ['[a-z]+', '']
```

## See Also

[`SequenceCases`](../s/SequenceCases.md) applies it over a string.
