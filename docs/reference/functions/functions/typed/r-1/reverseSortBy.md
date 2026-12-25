# reverseSortBy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/sorting-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/sorting-text.ts)

**Surfaces:** functions export

**Usage**

```ts
reverseSortBy<T>(list: readonly T[], keyFn: ((value: T, index: number) => unknown) | readonly ((value: T, index: number) => unknown)[], compare?: (a: unknown, b: unknown) => number): T[]
```

**See Also:** [`alphabeticSort`](../a-1/alphabeticSort.md) · [`characterRange`](../c-1/characterRange.md) · [`characters`](../c-1/characters.md) · [`findList`](../f-1/findList.md) · [`lexicographicSort`](../l-3/lexicographicSort.md) · [`numericalSort`](../n-2/numericalSort.md) · [`readList`](readList.md) · [`reverseSort`](reverseSort.md)
<!-- END GENERATED -->

Reverse sort by a key function.

## Details

- [`list`](../l-3/list.md) — Values to sort.
- `key` — Key function evaluated per element.

## Examples

### Basic Examples

```ts
reverseSortBy([1, 3, 2], (x) => x); // => [3, 2, 1]
```

## See Also

[`reverseSort`](reverseSort.md).
