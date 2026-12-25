# lexicographicSort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/sorting-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/sorting-text.ts)

**Surfaces:** functions export

**Usage**

```ts
lexicographicSort<T>(list: readonly T[]): T[]
```

**See Also:** [`alphabeticSort`](../a-1/alphabeticSort.md) · [`characterRange`](../c-1/characterRange.md) · [`characters`](../c-1/characters.md) · [`findList`](../f-1/findList.md) · [`numericalSort`](../n-2/numericalSort.md) · [`readList`](../r-1/readList.md) · [`reverseSort`](../r-1/reverseSort.md) · [`reverseSortBy`](../r-1/reverseSortBy.md)
<!-- END GENERATED -->

Lexicographic sort of strings or nested lists, Wolfram ordering.

## Details

- [`list`](list.md) — Values to sort.

## Examples

### Basic Examples

```ts
lexicographicSort(['b', 'a']); // => ['a', 'b']
```

## See Also

[`alphabeticSort`](../a-1/alphabeticSort.md) and [`numericalSort`](../n-2/numericalSort.md).
