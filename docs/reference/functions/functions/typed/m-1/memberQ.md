# memberQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/pattern-matching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/pattern-matching.ts)

**Surfaces:** functions export

**Usage**

```ts
memberQ<T = unknown>(list: readonly T[], pattern: ListPattern | WolframMatcher<T>, level: WolframLevelSpec = 1): boolean
```

**See Also:** [`blank`](../b-2/blank.md) · [`blankNullSequence`](../b-2/blankNullSequence.md) · [`blankSequence`](../b-2/blankSequence.md) · [`isPatternWildcard`](../i-1/isPatternWildcard.md) · [`noneMatch`](../n-1/noneMatch.md) · [`replaceList`](../r-1/replaceList.md)
<!-- END GENERATED -->

Whether a list contains a matching element at a level.

## Details

- [`list`](../l-3/list.md) — Input array.
- `pattern` — Value, wildcard, or matcher.
- `level` — Level spec (default 1).

## Examples

### Basic Examples

```ts
memberQ([1, 2], 2); // => true
```

## See Also

[`noneMatch`](../n-1/noneMatch.md) negates.
