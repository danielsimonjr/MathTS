# readList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/sorting-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/sorting-text.ts)

**Surfaces:** functions export

**Usage**

```ts
readList(source: string, type: WolframReadListType = 'Number', maxCount?: number): unknown[]
```

**See Also:** [`alphabeticSort`](../a-1/alphabeticSort.md) · [`characterRange`](../c-1/characterRange.md) · [`characters`](../c-1/characters.md) · [`findList`](../f-1/findList.md) · [`lexicographicSort`](../l-3/lexicographicSort.md) · [`numericalSort`](../n-2/numericalSort.md) · [`reverseSort`](reverseSort.md) · [`reverseSortBy`](reverseSortBy.md)
<!-- END GENERATED -->

Read whitespace-separated values from a string into a list.

## Details

- `s` — Input string.

## Examples

### Basic Examples

```ts
readList('1 2 3'); // => [1, 2, 3]
```

## See Also

[[`str2num`](../s-2/str2num.md)](../s-2/str2num.md) parses one number.
