# findList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/sorting-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/sorting-text.ts)

**Surfaces:** functions export

**Usage**

```ts
findList(source: string | readonly string[], pattern: string | readonly string[] | RegExp | ((line: string, index: number) => boolean), maxCount?: number, options?: WolframFindListOptions): string[]
```

**See Also:** [`alphabeticSort`](../a-1/alphabeticSort.md) · [`characterRange`](../c-1/characterRange.md) · [`characters`](../c-1/characters.md) · [`lexicographicSort`](../l-3/lexicographicSort.md) · [`numericalSort`](../n-2/numericalSort.md) · [`readList`](../r-1/readList.md) · [`reverseSort`](../r-1/reverseSort.md) · [`reverseSortBy`](../r-1/reverseSortBy.md)
<!-- END GENERATED -->

All occurrences of a sublist within a list of strings.

## Details

- `source` — Source list of strings.
- `sub` — Substring list to find.

## Examples

### Basic Examples

```ts
findList(['a', 'b', 'a'], 'a'); // => ['a', 'a']
```

## See Also

[[`position`](../p-3/position.md)](../p-3/position.md) gives coordinates.
