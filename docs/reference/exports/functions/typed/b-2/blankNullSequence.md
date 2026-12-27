# blankNullSequence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/pattern-matching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/pattern-matching.ts)

**Surfaces:** functions export

**Usage**

```ts
blankNullSequence(name?: string, test?: WildcardTest): PatternWildcard
blankNullSequence(test: WildcardTest): PatternWildcard
blankNullSequence(name?: string | WildcardTest, test?: WildcardTest): PatternWildcard
```

**See Also:** [`blank`](blank.md) · [`blankSequence`](blankSequence.md) · [`isPatternWildcard`](../i-1/isPatternWildcard.md) · [`memberQ`](../m-1/memberQ.md) · [`noneMatch`](../n-1/noneMatch.md) · [`replaceList`](../r-1/replaceList.md)
<!-- END GENERATED -->

Sequence wildcard `___` matching zero or more elements.

## Details

- `name` — Pattern variable name.

## Examples

### Basic Examples

```ts
blankNullSequence('x').min; // => 0
```

## See Also

[`blankSequence`](blankSequence.md).
