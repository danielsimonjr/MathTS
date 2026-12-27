# noneMatch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/pattern-matching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/pattern-matching.ts)

**Surfaces:** functions export

**Usage**

```ts
noneMatch<T = unknown>(list: readonly T[], pattern: ListPattern | WolframMatcher<T>, level: WolframLevelSpec = 1): boolean
```

**See Also:** [`blank`](../b-2/blank.md) · [`blankNullSequence`](../b-2/blankNullSequence.md) · [`blankSequence`](../b-2/blankSequence.md) · [`isPatternWildcard`](../i-1/isPatternWildcard.md) · [`memberQ`](../m-1/memberQ.md) · [`replaceList`](../r-1/replaceList.md)
<!-- END GENERATED -->

Whether no element of a list matches at a level.

## Details

- [`list`](../l-3/list.md) — Input array.
- `pattern` — Value, wildcard, or predicate.
- `level` — Level spec.

## Examples

### Basic Examples

```ts
noneMatch([1, 2], (x) => x > 5); // => true
```

## See Also

[`memberQ`](../m-1/memberQ.md).
