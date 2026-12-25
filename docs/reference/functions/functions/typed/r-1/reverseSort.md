# reverseSort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/sorting-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/sorting-text.ts)

**Surfaces:** functions export

**Usage**

```ts
reverseSort<T>(list: readonly T[], compare?: (a: T, b: T) => number): T[]
```

**See Also:** [`alphabeticSort`](../a-1/alphabeticSort.md) · [`characterRange`](../c-1/characterRange.md) · [`characters`](../c-1/characters.md) · [`findList`](../f-1/findList.md) · [`lexicographicSort`](../l-3/lexicographicSort.md) · [`numericalSort`](../n-2/numericalSort.md) · [`readList`](readList.md) · [`reverseSortBy`](reverseSortBy.md)
<!-- END GENERATED -->

Reverse-order sort of a list.

## Details

- [`list`](../l-3/list.md) — Values to sort descending.

## Examples

### Basic Examples

```ts
reverseSort([1, 3, 2]); // => [3, 2, 1]
```

## See Also

[`reverseSortBy`](reverseSortBy.md) sorts by a key.
