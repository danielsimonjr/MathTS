# blank

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/pattern-matching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/pattern-matching.ts)

**Surfaces:** functions export

**Usage**

```ts
blank(name?: string, test?: WildcardTest): PatternWildcard
blank(test: WildcardTest): PatternWildcard
blank(name?: string | WildcardTest, test?: WildcardTest): PatternWildcard
```

**See Also:** [`blankNullSequence`](blankNullSequence.md) · [`blankSequence`](blankSequence.md) · [`isPatternWildcard`](../i-1/isPatternWildcard.md) · [`memberQ`](../m-1/memberQ.md) · [`noneMatch`](../n-1/noneMatch.md) · [`replaceList`](../r-1/replaceList.md)
<!-- END GENERATED -->

Single-element wildcard `_` with a name: matches exactly one element.

## Details

- `name` — Optional pattern variable name; the result carries `kind: 'PatternWildcard'`.

## Examples

### Basic Examples

```ts
isPatternWildcard(blank('x')); // => true
```

## See Also

[`blankSequence`](blankSequence.md) matches one or more.
