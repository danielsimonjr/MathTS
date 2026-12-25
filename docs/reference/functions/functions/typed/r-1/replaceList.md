# replaceList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/pattern-matching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/pattern-matching.ts)

**Surfaces:** functions export

**Usage**

```ts
replaceList<R = unknown>(expr: unknown, rules: PatternRule<R>, maxResults?: number): R[]
replaceList<R = unknown>(expr: unknown, rules: readonly PatternRule<R>[], maxResults?: number): R[]
replaceList<R>(expr: unknown, rules: PatternRule<R> | readonly PatternRule<R>[], maxResults?: number): R[]
```

**See Also:** [`blank`](../b-2/blank.md) · [`blankNullSequence`](../b-2/blankNullSequence.md) · [`blankSequence`](../b-2/blankSequence.md) · [`isPatternWildcard`](../i-1/isPatternWildcard.md) · [`memberQ`](../m-1/memberQ.md) · [`noneMatch`](../n-1/noneMatch.md)
<!-- END GENERATED -->

Apply rules to an expression in every possible way, one result per match (Wolfram `ReplaceList`).

## Details

- `expr` — Expression to rewrite.
- `rules` — One `[pattern, replacement]` rule or an array of rules.
- `maxResults` — Result cap (default unlimited).
- One rule's matches sort by wildcard stretch, shortest first; the results of no rule give `[]`.

## Examples

### Basic Examples

```ts
replaceList([1, 2, 3], [[blankSequence('x'), blankSequence('y')], ({ x, y }) => [x, y]]); // => [[[1], [2, 3]], [[1, 2], [3]]]
```

## See Also

[`sequenceReplace`](../s-1/sequenceReplace.md).
