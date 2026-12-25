# blankSequence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/pattern-matching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/pattern-matching.ts)

**Surfaces:** functions export

**Usage**

```ts
blankSequence(name?: string, test?: WildcardTest): PatternWildcard
blankSequence(test: WildcardTest): PatternWildcard
blankSequence(name?: string | WildcardTest, test?: WildcardTest): PatternWildcard
```

**See Also:** [`blank`](blank.md) · [`blankNullSequence`](blankNullSequence.md) · [`isPatternWildcard`](../i-1/isPatternWildcard.md) · [`memberQ`](../m-1/memberQ.md) · [`noneMatch`](../n-1/noneMatch.md) · [`replaceList`](../r-1/replaceList.md)
<!-- END GENERATED -->

Sequence wildcard `__` with a name: matches one or more elements.

## Details

- `name` — Pattern variable name.

## Examples

### Basic Examples

```ts
blankSequence('x').sequence; // => true
```

## See Also

[`blankNullSequence`](blankNullSequence.md) allows zero.
