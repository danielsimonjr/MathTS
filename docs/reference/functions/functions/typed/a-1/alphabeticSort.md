# alphabeticSort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/sorting-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/sorting-text.ts)

**Surfaces:** functions export

**Usage**

```ts
alphabeticSort(list: readonly string[], locale = 'en'): string[]
```

**See Also:** [`characterRange`](../c-1/characterRange.md) · [`characters`](../c-1/characters.md) · [`findList`](../f-1/findList.md) · [`lexicographicSort`](../l-3/lexicographicSort.md) · [`numericalSort`](../n-2/numericalSort.md) · [`readList`](../r-1/readList.md) · [`reverseSort`](../r-1/reverseSort.md) · [`reverseSortBy`](../r-1/reverseSortBy.md)
<!-- END GENERATED -->

Sort strings alphabeticaly, case-sensitively ordered as Wolfram sorts them.

## Details

- [`list`](../l-3/list.md) — List of strings.

## Examples

### Basic Examples

```ts
alphabeticSort(['b', 'a']); // => ['a', 'b']
```

## See Also

[`lexicographicSort`](../l-3/lexicographicSort.md) and [`numericalSort`](../n-2/numericalSort.md).
