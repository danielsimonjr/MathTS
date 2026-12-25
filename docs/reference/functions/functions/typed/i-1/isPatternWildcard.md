# isPatternWildcard

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/pattern-matching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/pattern-matching.ts)

**Surfaces:** functions export

**Usage**

```ts
isPatternWildcard(value: unknown): value is PatternWildcard
```

**See Also:** [`blank`](../b-2/blank.md) · [`blankNullSequence`](../b-2/blankNullSequence.md) · [`blankSequence`](../b-2/blankSequence.md) · [`memberQ`](../m-1/memberQ.md) · [`noneMatch`](../n-1/noneMatch.md) · [`replaceList`](../r-1/replaceList.md)
<!-- END GENERATED -->

Whether a value is a pattern wildcard.

## Details

- [`value`](../../../core/types/t-v/value.md) — Value tested.

## Examples

### Basic Examples

```ts
isPatternWildcard(blank('x')); // => true
isPatternWildcard(1); // => false
```

## See Also

[[`blank`](../b-2/blank.md)](../b-2/blank.md) builds one.
